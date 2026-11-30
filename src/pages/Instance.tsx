import { lazy, Suspense, startTransition, useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Activity, ChevronLeft, LayoutGrid, RefreshCw } from "lucide-react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import "uplot/dist/uPlot.min.css";
import { InstanceOverview } from "@/components/instance/InstanceOverview";
import { InstanceSwitcher } from "@/components/instance/InstanceSwitcher";
import { Flag } from "@/components/ui/Flag";
import { InstanceChartLoading } from "@/components/instance/InstancePanel";
import { clampHistoryHours } from "@/components/instance/networkRange";
import { NetworkRangeSelector } from "@/components/instance/NetworkRangeSelector";
import { LoadChart } from "@/components/instance/LoadChart";
import { Spinner } from "@/components/ui/Spinner";
import {
  buildLoadTimeRangeOptions,
  buildPingTimeRangeOptions,
} from "@/components/instance/chartShared";
import { usePublicConfig } from "@/hooks/usePublicConfig";
import { useNodeMeta, useNodeMetrics, useNodeStoreStatus } from "@/hooks/useNode";
import { useThemeSettings } from "@/hooks/useThemeSettings";
import { formatBandwidthLabel } from "@/utils/format";

const DEFAULT_PING_HOURS = 1;
const loadPingChart = () => import("@/components/instance/PingChart").then((module) => ({ default: module.PingChart }));
const PingChart = lazy(loadPingChart);

export function Instance() {
  const { uuid } = useParams<{ uuid: string }>();
  const { data: config } = usePublicConfig();
  const themeSettings = useThemeSettings();
  const meta = useNodeMeta(uuid ?? "");
  const metrics = useNodeMetrics(uuid ?? "");
  const storeStatus = useNodeStoreStatus(Boolean(uuid));
  const [chartType, setChartType] = useState<"load" | "ping">("load");
  const [pingVisited, setPingVisited] = useState(false);
  const [loadHours, setLoadHours] = useState(1);
  const queryClient = useQueryClient();
  const recordFilter = { predicate: (query: { queryKey: readonly unknown[] }) => query.queryKey[0] === "records" && query.queryKey[2] === uuid };
  const fetching = useIsFetching(recordFilter) > 0;
  const [trafficHours, setTrafficHours] = useState(1);
  const [pingHours, setPingHours] = useState(DEFAULT_PING_HOURS);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [uuid]);

  const metricRetentionHours =
    config?.metric_retention_days && config.metric_retention_days > 0
      ? config.metric_retention_days * 24
      : null;

  const loadRanges = useMemo(
    () => buildLoadTimeRangeOptions(metricRetentionHours ?? config?.record_preserve_time),
    [config?.record_preserve_time, metricRetentionHours],
  );
  const pingRanges = useMemo(
    () => buildPingTimeRangeOptions(metricRetentionHours ?? config?.ping_record_preserve_time),
    [config?.ping_record_preserve_time, metricRetentionHours],
  );
  const showPingChart = themeSettings.isReady && themeSettings.showPingChart;

  useEffect(() => {
    setTrafficHours((value) => clampHistoryHours(value, loadRanges));
  }, [loadRanges]);

  useEffect(() => {
    setLoadHours((value) => clampHistoryHours(value, loadRanges));
  }, [loadRanges]);

  useEffect(() => {
    setPingHours((value) => clampHistoryHours(value, pingRanges));
  }, [pingRanges]);

  useEffect(() => {
    if (!showPingChart && chartType === "ping") {
      setChartType("load");
    }
  }, [chartType, showPingChart]);

  if (!uuid) return null;

  if (!meta) {
    const message = storeStatus.hydrated
      ? "找不到这个实例，它可能已被删除或链接无效。"
      : storeStatus.nodeInfoError
        ? "节点列表加载失败，系统正在自动重试。"
        : null;
    return (
      <div className="flex flex-col gap-5 py-2">
        <Link to="/" className="instance-page-back">
          <ChevronLeft size={14} />
          返回
        </Link>
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
          {message ? (
            <>
              <div className="text-[15px] font-semibold text-(--text-primary)">
                {storeStatus.hydrated ? "实例不存在" : "暂时无法加载实例"}
              </div>
              <p className="text-[13px] text-(--text-secondary)">{message}</p>
            </>
          ) : (
            <Spinner size={24} label="正在加载实例" />
          )}
        </div>
      </div>
    );
  }

  const bandwidthLabel = formatBandwidthLabel(meta.bandwidth);
  return (
    <div className="instance-detail-page">
      <header className="instance-detail-header">
      <Link
        to="/"
        className="instance-page-back"
      >
        <ChevronLeft size={14} />
        <span className="sr-only">返回首页</span>
      </Link>
      <Flag region={meta.region} size={24} />
      <div className="instance-detail-heading"><h1>{meta.name}</h1><span>{meta.os || "—"} · {meta.arch || "—"}{bandwidthLabel ? ` · ${bandwidthLabel}` : ""}</span></div>
      <InstanceSwitcher currentUuid={uuid} />
      <div className="instance-chart-controls">
        <div className="instance-segmented instance-detail-tabs" role="group" aria-label="服务器详情视图">
          <button
            type="button"
            data-active={chartType === "load" ? "true" : "false"}
            aria-pressed={chartType === "load"}
            onClick={() => {
              startTransition(() => setChartType("load"));
            }}
          >
            <LayoutGrid size={18} aria-hidden />资源详情
          </button>
          {showPingChart && (
            <button
              type="button"
              data-active={chartType === "ping" ? "true" : "false"}
              aria-pressed={chartType === "ping"}
              onPointerEnter={() => { void loadPingChart().catch(() => {}); }}
              onFocus={() => { void loadPingChart().catch(() => {}); }}
              onClick={() => {
              startTransition(() => { setPingVisited(true); setChartType("ping"); });
              }}
            >
              <Activity size={18} aria-hidden />网络监测
            </button>
          )}
        </div>
      </div>
      <div className="instance-detail-header-actions">
        <span className={`instance-detail-status${metrics?.online ? " is-online" : ""}`}>{metrics ? metrics.online ? "在线" : "离线" : "加载中"}</span>
        <button type="button" className="instance-toggle-button" disabled={fetching} aria-busy={fetching} title="刷新历史数据，实时指标自动更新" onClick={() => void queryClient.invalidateQueries(recordFilter)}><RefreshCw size={14} aria-hidden />{fetching ? "刷新中" : "刷新数据"}</button>
      </div>
      </header>
      <div className="instance-chart-stage">
        <div
          className="instance-chart-view"
          hidden={chartType !== "load"}
          aria-hidden={chartType !== "load"}
        >
          <InstanceOverview uuid={uuid} hours={trafficHours} active={chartType === "load"} rangeControls={<NetworkRangeSelector ranges={loadRanges} value={trafficHours} label="实时流量时间范围" onChange={(value) => startTransition(() => setTrafficHours(value))} />} />
          <LoadChart uuid={uuid} hours={loadHours} active={chartType === "load"} resourceOnly rangeControls={<NetworkRangeSelector ranges={loadRanges} value={loadHours} label="历史趋势时间范围" onChange={(value) => startTransition(() => setLoadHours(value))} />} />
        </div>
        <div
          className="instance-chart-view"
          hidden={chartType !== "ping"}
          aria-hidden={chartType !== "ping"}
        >
          {showPingChart && pingVisited ? (
            <Suspense fallback={<InstanceChartLoading title="网络监测" />}>
            <PingChart
              uuid={uuid}
              hours={pingHours}
              active={chartType === "ping"}
              detailPage
              rangeControls={<NetworkRangeSelector ranges={pingRanges} value={pingHours} onChange={(value) => startTransition(() => setPingHours(value))} />}
            />
            </Suspense>
          ) : null}
        </div>
      </div>
    </div>
  );
}
