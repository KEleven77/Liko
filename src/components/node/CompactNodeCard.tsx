import { memo, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUp, Zap } from "lucide-react";
import { clsx } from "clsx";
import { useNodeCardModel } from "@/hooks/useNodeCardModel";
import { useThemeSettings } from "@/hooks/useThemeSettings";
import { formatBandwidthLabel, formatBytes } from "@/utils/format";
import { tagHue } from "@/utils/tagColor";
import { MultiPingStatus } from "./MultiPingStatus";
import { CardRegionBadge } from "./CardRegionBadge";
import { NodeTodayTrafficPopover } from "./NodeTodayTrafficPopover";
import { formatCompactExpire, formatCompactPercent, formatCompactUptime } from "./nodeCardShared";
import type { NodeInfo, NodeMetrics } from "@/types/komari";

type CompactNode = NodeInfo & NodeMetrics;

function clamp01(value: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

const CompactRateTrend = memo(function CompactRateTrend({ rate, online }: { rate: number; online: boolean }) {
  const [samples, setSamples] = useState<number[]>([]);
  useEffect(() => {
    if (online && Number.isFinite(rate)) {
      setSamples((previous) => [...previous.slice(-9), rate]);
    } else {
      setSamples([]);
    }
  }, [rate, online]);

  let points = "";
  if (online && samples.length >= 2) {
    const low = Math.min(...samples);
    const span = Math.max(1, Math.max(...samples) - low);
    points = samples.map((sample, i) =>
      `${i * 100 / (samples.length - 1)},${14 - 12 * (sample - low) / span}`,
    ).join(" ");
  }
  return (
    <svg className="preview-node-rate-trend" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">
      {points && <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
});

function formatGaugeCapacity(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return undefined;
  const [amount, unit] = formatBytes(bytes).split(" ");
  return `${Number(amount)}${unit === "B" ? unit : unit.slice(0, -1)}`;
}

const CompactGauge = memo(function CompactGauge({
  label,
  capacity,
  value,
  detail,
  color,
  fraction,
}: {
  label: string;
  capacity?: string;
  value: string;
  detail?: string;
  color: string;
  fraction: number;
}) {
  const progress = clamp01(fraction);

  return (
    <div
      className="compact-node-gauge"
      title={detail ? `${label} ${value} · ${detail}` : `${label} ${value}`}
    >
      <strong className="compact-node-gauge-ring tabular">
        <svg className="compact-node-gauge-arc" aria-hidden="true">
          <circle cx="50%" cy="50%" stroke="var(--progress-bg)" />
          {progress > 0 && (
            <circle
              cx="50%"
              cy="50%"
              pathLength={1}
              stroke={color}
              strokeDasharray={progress < 1 ? `${progress} 1` : undefined}
              strokeLinecap="round"
            />
          )}
        </svg>
        {value}
      </strong>
      <span className="compact-node-gauge-label">
        {capacity && <span className="compact-node-gauge-capacity">{capacity} · </span>}{label}
      </span>
    </div>
  );
});

const CompactNodeVitals = memo(function CompactNodeVitals({
  cpuCores,
  cpuPct,
  ramPct,
  ramUsed,
  ramTotal,
  diskPct,
  diskUsed,
  diskTotal,
  load1,
  load5,
  load15,
  loadFraction,
}: Pick<CompactNode, "cpuPct" | "ramPct" | "ramUsed" | "ramTotal" | "diskPct" | "diskUsed" | "diskTotal" | "load1" | "load5" | "load15"> & {
  cpuCores: number;
  loadFraction: number;
}) {
  return (
    <div className="compact-node-vitals">
      <CompactGauge
        label="CPU"
        capacity={cpuCores > 0 ? `${cpuCores}核` : undefined}
        value={formatCompactPercent(cpuPct)}
        detail={`${cpuCores || 0} 核`}
        fraction={cpuPct / 100}
        color="var(--progress-cpu)"
      />
      <CompactGauge
        label="内存"
        capacity={formatGaugeCapacity(ramTotal)}
        value={formatCompactPercent(ramPct)}
        detail={`${formatBytes(ramUsed)} / ${formatBytes(ramTotal)}`}
        fraction={ramPct / 100}
        color="var(--progress-memory)"
      />
      <CompactGauge
        label="磁盘"
        capacity={formatGaugeCapacity(diskTotal)}
        value={formatCompactPercent(diskPct)}
        detail={`${formatBytes(diskUsed)} / ${formatBytes(diskTotal)}`}
        fraction={diskPct / 100}
        color="var(--progress-disk)"
      />
      <CompactGauge
        label="负载"
        value={load1.toFixed(2)}
        detail={`${load5.toFixed(2)} / ${load15.toFixed(2)}`}
        fraction={loadFraction}
        color="var(--progress-load)"
      />
    </div>
  );
});

export const CompactNodeCard = memo(function CompactNodeCard({
  uuid,
  size = "compact",
  showTodayTraffic = true,
}: {
  uuid: string;
  size?: "compact" | "mini";
  showTodayTraffic?: boolean;
}) {
  const themeSettings = useThemeSettings();
  const showBilling = themeSettings.isReady && (size !== "compact" || themeSettings.compactShowBilling);
  const model = useNodeCardModel(uuid, {
    includeRemainingValue: showBilling,
    pingBucketCount: 20,
    includeMultiPing: true,
    multiPingLimit: 6,
  });
  const navigate = useNavigate();
  const openDetails = (event: React.MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented || !(event.target instanceof Element)) return;
    if (event.target.closest('a, button, input, select, textarea, [role="button"], [role="dialog"], [data-card-interactive]')) return;
    if (window.getSelection()?.toString()) return;
    navigate(`/instance/${encodeURIComponent(uuid)}`);
  };

  if (!model.node) {
    return <div className="compact-node-card animate-pulse" aria-busy />;
  }

  const {
    node,
    traffic,
    trafficResetLabel,
    homepagePingLines,
    compactFooterTags: footerTags,
    compactRenewalPrice,
    remainingValue,
    remainingValueInCny,
    isPriceVisible,
    expire,
    expireColor,
    upRate,
    downRate,
    isOffline,
    loadFraction,
    osName,
  } = model;
  const isMini = size === "mini";
  const bandwidthLabel = formatBandwidthLabel(node.bandwidth);
  const showTrafficTotal = themeSettings.isReady && (size !== "compact" || themeSettings.compactShowTrafficTotal);
  const showAssetValue = showBilling && isPriceVisible;
  const remainingLabel = `剩余 ${remainingValue ?? "—"}`;
  const convertedLabel = remainingValueInCny ? ` (≈ ${remainingValueInCny})` : "";
  const showUptime = themeSettings.isReady && (size !== "compact" || themeSettings.compactShowUptime);
  // 开关关闭或节点离线时,完全跳过格式化工作。
  const uptimeLabel = showUptime && !isOffline ? formatCompactUptime(node.uptime) : "";

  const previewTags = [
    ...(node.group ? [{ label: node.group, color: "gray" }] : []),
    ...footerTags.filter((tag) => tag.label !== node.group),
  ].slice(0, 6);
  return (
    <article className={clsx("compact-node-card preview-node-v1", isMini && "mini-node-card is-mini-layout", isOffline && "is-offline")} onClick={openDetails}>
      <header className="preview-node-header">
        <CardRegionBadge region={node.region} />
        <div className="preview-node-heading">
          <Link to={`/instance/${encodeURIComponent(node.uuid)}`} className="compact-node-title" title={node.name}>{node.name}</Link>
          <span className="preview-node-meta">
            <span>{osName} · {node.arch || "—"}</span>
            {showBilling && !showAssetValue && <span className="preview-node-expiry" style={{ color: expireColor }}>{formatCompactExpire(expire)}</span>}
          </span>
        </div>
        <span className={clsx("preview-node-status", isOffline && "is-offline")}>{isOffline ? "离线" : uptimeLabel || "在线"}</span>
      </header>
      <div className="preview-node-rates">
        {[{ label: "上传", icon: <ArrowUp size={14} />, rate: upRate, sample: node.netUp, total: node.trafficUp, tone: "var(--progress-cpu)" },
          { label: "下载", icon: <ArrowDown size={14} />, rate: downRate, sample: node.netDown, total: node.trafficDown, tone: "var(--status-success)" }].map(({label, icon, rate, sample, total, tone}) => (
          <div className="preview-node-rate" key={label} style={{"--rate-tone": tone} as CSSProperties}>
            <div className="preview-node-rate-head">
              <span className="preview-node-rate-label">{icon}{label}</span>
              {showTrafficTotal && <span className="preview-node-rate-total tabular" title={`累计 ${formatBytes(total)}`}>{formatBytes(total)}</span>}
            </div>
            <strong className="tabular">{rate.value}<small>{rate.unit}</small></strong>
            {!isMini && <CompactRateTrend rate={sample} online={!isOffline} />}
          </div>
        ))}
      </div>
      <CompactNodeVitals
        cpuCores={node.cpu_cores}
        cpuPct={node.cpuPct}
        ramPct={node.ramPct}
        ramUsed={node.ramUsed}
        ramTotal={node.ramTotal || node.mem_total}
        diskPct={node.diskPct}
        diskUsed={node.diskUsed}
        diskTotal={node.diskTotal || node.disk_total}
        load1={node.load1}
        load5={node.load5}
        load15={node.load15}
        loadFraction={loadFraction}
      />
      <section className="preview-node-network">
        <div className="preview-node-network-labels">
          <div className="preview-node-network-heading">
            <strong>网络质量</strong><span className="preview-node-network-range" title="最近 1 小时">1h</span>
          </div>
          <span>延迟</span><span>丢包</span>
        </div>
        <MultiPingStatus uuid={node.uuid} name={node.name} lines={homepagePingLines} />
      </section>
      <section className="preview-node-traffic" style={{"--compact-gauge-color": traffic.color, "--compact-gauge-fill": `${clamp01(traffic.fraction) * 100}%`} as CSSProperties}>
        <div className="preview-node-section-head preview-node-quota-head">
          <span className="preview-node-traffic-label tabular" title="已用流量 / 配额"><strong>{traffic.detail}</strong>{size !== "compact" && showTodayTraffic && <NodeTodayTrafficPopover uuid={uuid} />}</span>
          <span className="preview-node-quota-meta">{trafficResetLabel && <span>{trafficResetLabel}</span>}<strong className="tabular">{(traffic.fraction * 100).toFixed(2)}%</strong></span>
        </div>
        <div className="compact-node-gauge-track" aria-hidden="true" />
      </section>
      <footer className="preview-node-footer">
        {showAssetValue && <div className="preview-node-asset-value">
          <strong className="preview-node-asset-price tabular">{compactRenewalPrice || "免费"}</strong>
          <span className="preview-node-asset-details tabular" title={`${remainingLabel}${convertedLabel}`}>
            <span>{remainingLabel}</span>
            {convertedLabel && <span>{convertedLabel}</span>}
          </span>
          <strong className="preview-node-asset-expiry tabular" style={{ color: expireColor }} title="有效期">{formatCompactExpire(expire)}</strong>
        </div>}
        {(previewTags.length > 0 || bandwidthLabel) && <div className="preview-node-footer-summary">
          {previewTags.length > 0 && <div className="preview-node-tags">{previewTags.map((tag,index) => <span
            key={`${tag.label}-${index}`}
            className="compact-node-tag"
            data-tag={tag.color}
            data-long={tag.label.length > 4 || undefined}
            title={tag.label}
            style={tag.label === node.group ? undefined : { "--tag-hue": tagHue(tag.label) } as CSSProperties}
          ><span>{tag.label}</span></span>)}</div>}
          {bandwidthLabel && <span className="preview-node-bandwidth" title={`带宽 ${bandwidthLabel}`}><Zap size={13} aria-hidden="true" /><span>{bandwidthLabel}</span></span>}
        </div>}
      </footer>
    </article>
  );
});
