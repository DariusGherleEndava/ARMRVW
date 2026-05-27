import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  Box,
  Cable,
  Camera,
  Check,
  ChevronRight,
  CircleStop,
  Code2,
  Cpu,
  Database,
  Download,
  FileText,
  Folder,
  Gauge,
  GitBranch,
  HardDrive,
  Home,
  Layers,
  ListChecks,
  Menu,
  Pause,
  Play,
  Radio,
  Rocket,
  Save,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Terminal,
  Wifi,
} from 'lucide-react';
import {
  ArmLogo,
  DataTable,
  LinearMetric,
  ProcessMap,
  Sparkline,
  StatusBadge,
  TelemetryMetric,
} from './components';
import {
  actuatorRows,
  compatibilityChecks,
  extraTelemetryMetrics,
  ioMappings,
  physicalRun,
  physicalChecklist,
  project,
  report,
  sensors,
  servoStates,
  signalProfiles,
  simulation,
  telemetryRows,
  topicRows,
  validationThresholds,
  wheelOdometry,
} from './data';
import type { MetricSeries, ParityMetric } from './types';

type ViewKey =
  | 'mission'
  | 'telemetry'
  | 'validate'
  | 'configure'
  | 'pipeline'
  | 'logs';
type SessionState = 'running' | 'paused' | 'stopped';
type SignalProfile = {
  min: number;
  max: number;
  baseline: number;
  amplitude: number;
  unit: string;
  precision: number;
};

const navItems: Array<{ key: ViewKey; label: string; icon: typeof Home; group: 'Operations' | 'Quality' | 'Setup' | 'System' }> = [
  { key: 'mission', label: 'Mission', icon: Home, group: 'Operations' },
  { key: 'telemetry', label: 'Telemetry', icon: Activity, group: 'Operations' },
  { key: 'validate', label: 'Validate', icon: ShieldCheck, group: 'Quality' },
  { key: 'configure', label: 'Configure', icon: SlidersHorizontal, group: 'Setup' },
  { key: 'pipeline', label: 'Pipeline', icon: Rocket, group: 'Setup' },
  { key: 'logs', label: 'Logs', icon: Terminal, group: 'System' },
];

const sensorIconMap = {
  camera: Camera,
  imu: Gauge,
  drive: Radio,
  servo: Cpu,
  power: HardDrive,
};

const softwareComponents = [
  { name: 'lekiwi-core', detail: 'Main application', tag: ':latest', status: 'Built' },
  { name: 'ros2-humble', detail: 'ROS 2 Humble', tag: ':humble', status: 'Built' },
  { name: 'opencv', detail: 'OpenCV 4.8', tag: ':4.8', status: 'Built' },
  { name: 'custom-drivers', detail: 'LeKiwi drivers', tag: ':latest', status: 'Needs Build' },
  { name: 'web-telemetry', detail: 'Telemetry UI', tag: ':latest', status: 'Needs Build' },
];

const logs = [
  '[12:44:01] session #1024 created for lekiwi_pick_place_can_v1',
  '[12:44:08] MuJoCo scene loaded: lekiwi_room.xml',
  '[12:44:19] ROS 2 bridge connected to /camera/image_raw and /cmd_vel',
  '[12:45:02] Policy artifact imported: pick_place_policy.onnx',
  '[12:46:12] Validation run 23/25 passed; parity score 93',
  '[12:46:40] Physical telemetry replay attached for comparison',
];

const processNodes = [
  { id: 'start', title: 'Start validation project', type: 'start', status: 'complete' },
  { id: 'upload', title: 'Upload workload', type: 'action', status: 'complete' },
  { id: 'review', title: 'Review uploaded workload', type: 'action', status: 'complete' },
  { id: 'ready', title: 'Workload ready?', type: 'decision', status: 'complete' },
  { id: 'simulateReady', title: 'Workload ready to simulate', type: 'action', status: 'complete' },
  { id: 'sim', title: 'Run MuJoCo simulation', type: 'action', status: 'active' },
  { id: 'results', title: 'Review simulation results', type: 'action', status: 'pending' },
  { id: 'physicalDecision', title: 'Deploy to physical robot?', type: 'decision', status: 'pending' },
  { id: 'physical', title: 'Deploy to physical robot', type: 'action', status: 'pending' },
  { id: 'report', title: 'Generate readiness report', type: 'action', status: 'pending' },
  { id: 'delivered', title: 'Report delivered', type: 'end', status: 'pending' },
];

const projectTemplates = [
  ['LeKiwi Pick-and-Place', 'SO-101 arm, 3-wheel base, 3 cans', 'Recommended'],
  ['LeKiwi Navigation Course', 'Holonomic base, lane marker, obstacle gate', 'Available'],
  ['Blank Robotics Workload', 'Bring ROS 2 package, policy, scene metadata', 'Advanced'],
];

const workloadFiles = [
  ['policy.onnx', '18.4 MB', 'Policy artifact', 'Ready'],
  ['ros2_ws.tar.gz', '182 MB', 'Runtime workspace', 'Ready'],
  ['scenario.yaml', '12 KB', 'Task and criteria metadata', 'Ready'],
  ['mujoco/lekiwi_room.xml', '86 KB', 'Simulation scene', 'Ready'],
  ['calibration.json', '24 KB', 'Sensor and actuator calibration', 'Warning'],
];

const sceneParameters = [
  ['Task', 'Pick-and-place 3 cans'],
  ['Scene', 'LeKiwi room / MuJoCo lab'],
  ['Lighting', '650 lux, mixed indoor'],
  ['Floor friction', '0.82 static / 0.71 dynamic'],
  ['Object mass', '0.33 kg average'],
  ['Random seeds', '25 scenario variants'],
  ['Success criteria', '>= 90% task completion, <= 35 ms inference latency'],
  ['Failure criteria', 'collision, dropped object, timeout, thermal throttle'],
];

const awsJobs = [
  ['job-1024-01', 'S3 artifact sync', 'Complete', '00:00:18'],
  ['job-1024-02', 'ECS MuJoCo simulation worker', 'Running', '00:12:46'],
  ['job-1024-03', 'CloudWatch telemetry stream', 'Running', '00:12:44'],
  ['job-1024-04', 'Validation service aggregation', 'Queued', '--'],
  ['job-1024-05', 'Report renderer', 'Waiting', '--'],
];

const modelTrainingRows = [
  ['Mode', 'Import policy first, optional fine-tune'],
  ['Policy artifact', 'pick_place_policy.onnx'],
  ['Training dataset', '25 simulated scenarios + 5 replay traces'],
  ['Framework', 'PyTorch export to ONNX Runtime'],
  ['Target runtime', 'linux/arm64, Raspberry Pi 5 profile'],
  ['Expected training time', '8 min lightweight adaptation'],
];

const artifactRows = [
  ['simulation.webm', 'Video evidence', 'S3 / sessions/1024/video', 'Captured'],
  ['observations.parquet', 'Observations and camera metadata', 'S3 / telemetry', 'Captured'],
  ['actions.parquet', 'Policy outputs and actuator commands', 'S3 / telemetry', 'Captured'],
  ['scenario_metadata.json', 'Scene, seeds, objective, thresholds', 'S3 / metadata', 'Captured'],
  ['policy.onnx', 'Imported model artifact', 'S3 / models', 'Captured'],
  ['physical_replay.json', 'Real-world telemetry comparison', 'S3 / physical', 'Captured'],
  ['readiness_report.pdf', 'Exportable report', 'S3 / reports', 'Pending'],
];

const scenarioMatrix = [
  [96, 94, 91, 88, 93, 97, 95, 90],
  [92, 90, 86, 84, 89, 94, 91, 87],
  [98, 95, 93, 91, 96, 99, 97, 94],
  [90, 88, 82, 79, 84, 91, 89, 83],
  [95, 93, 89, 86, 92, 96, 94, 90],
];

const riskMatrix = [
  ['Task success', 96, 'Low'],
  ['Latency margin', 82, 'Low'],
  ['Thermal headroom', 74, 'Watch'],
  ['Memory headroom', 79, 'Low'],
  ['Sensor fidelity', 88, 'Low'],
  ['Sim-to-real delta', 90, 'Low'],
  ['Physical readiness', 84, 'Watch'],
];

const workloadComposition = [
  ['ROS 2 workspace', 182, 'MB'],
  ['Policy model', 18.4, 'MB'],
  ['MuJoCo scene', 0.086, 'MB'],
  ['Telemetry sample', 64, 'MB'],
  ['Report assets', 12, 'MB'],
];

const storageBreakdown = [
  ['Video evidence', 412, 'MB'],
  ['Observations', 286, 'MB'],
  ['Actions', 94, 'MB'],
  ['Logs', 18, 'MB'],
  ['Model artifacts', 38, 'MB'],
];

const buildStages = [
  ['Source sync', 100],
  ['Docker build', 82],
  ['Unit smoke tests', 76],
  ['Runtime package', 68],
  ['Deploy bundle', 54],
];

const latencyBuckets = [4, 9, 18, 31, 42, 38, 27, 14, 7, 3];

function hashLabel(label: string) {
  return label.split('').reduce((total, char, index) => total + char.charCodeAt(0) * (index + 11), 17);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function profileFor(label: string, fallbackValue: string, fallbackUnit = ''): SignalProfile {
  if (signalProfiles[label]) return signalProfiles[label];
  const numeric = Number.parseFloat(fallbackValue);
  const baseline = Number.isFinite(numeric) ? numeric : 42;
  const amplitude = Math.max(Math.abs(baseline) * 0.08, 1);
  return {
    min: baseline - amplitude * 2.2,
    max: baseline + amplitude * 2.2,
    baseline,
    amplitude,
    unit: fallbackUnit,
    precision: Math.abs(baseline) < 10 ? 2 : 0,
  };
}

function signalValue(profile: SignalProfile, seed: number, frame: number) {
  const t = frame / 3.4;
  const wave =
    Math.sin(t + seed * 0.017) * profile.amplitude +
    Math.sin(t * 0.37 + seed * 0.041) * profile.amplitude * 0.46 +
    Math.sin(t * 1.72 + seed * 0.011) * profile.amplitude * 0.18;
  const jitter = Math.sin((frame + seed) * 1.618) * profile.amplitude * 0.08;
  return clamp(profile.baseline + wave + jitter, profile.min, profile.max);
}

function formatSignal(value: number, profile: SignalProfile) {
  return value.toFixed(profile.precision);
}

function useLiveSeries(label: string, fallbackValue: string, fallbackUnit = '', length = 34) {
  const profile = useMemo(() => profileFor(label, fallbackValue, fallbackUnit), [fallbackValue, fallbackUnit, label]);
  const seed = useMemo(() => hashLabel(label), [label]);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setFrame((current) => current + 1);
    }, 720 + (seed % 5) * 70);
    return () => window.clearInterval(interval);
  }, [seed]);

  const values = useMemo(
    () => Array.from({ length }, (_, index) => signalValue(profile, seed, frame - length + index + 1)),
    [frame, length, profile, seed],
  );

  return {
    values,
    displayValue: formatSignal(values[values.length - 1], profile),
    min: profile.min,
    max: profile.max,
    unit: profile.unit,
  };
}

function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`panel ${className}`}>{children}</section>;
}

function PanelHeader({ title, meta, action }: { title: string; meta?: string; action?: ReactNode }) {
  return (
    <div className="panel-header">
      <div>
        <h2>{title}</h2>
        {meta ? <p>{meta}</p> : null}
      </div>
      {action}
    </div>
  );
}

function Button({
  children,
  variant = 'secondary',
  onClick,
}: {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger';
  onClick?: () => void;
}) {
  return (
    <button className={`button button-${variant}`} onClick={onClick}>
      {children}
    </button>
  );
}

function LiveTelemetryMetric({ label, value, unit, metric, prominent = false }: { label: string; value: string; unit: string; metric: MetricSeries; prominent?: boolean }) {
  const live = useLiveSeries(label, value, unit);
  const displayValue = label === 'Uptime' ? value : live.displayValue;
  const displayUnit = label === 'Uptime' ? unit : live.unit;

  return (
    <div className={prominent ? 'metric-prominent' : undefined}>
      <TelemetryMetric label={label} value={displayValue} unit={displayUnit} metric={metric} liveValues={live.values} min={live.min} max={live.max} />
    </div>
  );
}

function BarMeter({ label, value, max, unit = '' }: { label: string; value: number; max: number; unit?: string }) {
  const percent = Math.min(100, (value / max) * 100);
  return <LinearMetric label={label} value={value} unit={unit} progress={percent} />;
}

function Heatmap({ title, data, labels }: { title: string; data: number[][]; labels: string[] }) {
  return (
    <div className="heatmap-wrap">
      <div className="viz-title">{title}</div>
      <div className="heatmap">
        {data.map((row, rowIndex) => (
          <div className="heatmap-row" key={`${title}-${labels[rowIndex]}`}>
            <span>{labels[rowIndex]}</span>
            {row.map((value, index) => (
              <i
                title={`${labels[rowIndex]} scenario ${index + 1}: ${value}%`}
                style={{ '--heat': value } as CSSProperties}
                key={`${labels[rowIndex]}-${index}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Histogram({ title, buckets }: { title: string; buckets: number[] }) {
  const max = Math.max(...buckets);
  return (
    <div className="histogram-wrap">
      <div className="viz-title">{title}</div>
      <div className="histogram">
        {buckets.map((bucket, index) => (
          <i style={{ height: `${(bucket / max) * 100}%` }} title={`${bucket} samples`} key={`${bucket}-${index}`} />
        ))}
      </div>
      <div className="histogram-axis">
        <span>18 ms</span>
        <span>36 ms</span>
      </div>
    </div>
  );
}

function RiskBars({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`risk-bars ${compact ? 'compact' : ''}`}>
      {riskMatrix.map(([label, score, risk]) => (
        <div className="risk-row" key={label}>
          <span>{label}</span>
          <i><b style={{ width: `${score}%` }} /></i>
          <strong className={risk === 'Watch' ? 'watch' : ''}>{risk}</strong>
        </div>
      ))}
    </div>
  );
}

function JobTimeline() {
  return (
    <div className="job-timeline">
      {awsJobs.map(([id, stage, status], index) => (
        <div className={status === 'Running' ? 'running' : status === 'Complete' ? 'complete' : ''} key={id}>
          <span>{index + 1}</span>
          <strong>{stage}</strong>
          <small>{status}</small>
        </div>
      ))}
    </div>
  );
}

function StorageBars() {
  const max = Math.max(...storageBreakdown.map(([, value]) => Number(value)));
  return (
    <div className="storage-bars">
      {storageBreakdown.map(([label, value, unit]) => (
        <BarMeter label={label as string} value={Number(value)} max={max} unit={unit as string} key={label as string} />
      ))}
    </div>
  );
}

function SimulationViewport() {
  return (
    <Panel className="viewport-panel">
      <div className="viewport-toolbar">
        <label>
          Camera
          <select defaultValue="front">
            <option value="front">Front Camera</option>
            <option value="depth">Depth Camera</option>
            <option value="overhead">Overhead</option>
          </select>
        </label>
        <div className="toolbar-group">
          <button className="toggle-button active">Realtime</button>
          <button className="toggle-button">RTX</button>
          <Button><Camera size={15} />Capture</Button>
        </div>
      </div>
      <div className="viewport-media">
        <span className="live-badge"><i />Live</span>
        <img src="/assets/lekiwi-sim.svg" alt="MuJoCo LeKiwi 3D simulation viewport" />
      </div>
      <div className="secondary-feeds">
        <div className="mini-feed">
          <div>
            <span>Wrist Camera</span>
            <strong>/dev/video1</strong>
          </div>
          <img src="/assets/lekiwi-physical.svg" alt="Wrist camera evidence feed" />
          <small>640x480 @ 29.6fps</small>
        </div>
        <div className="mini-feed signal-feed">
          <div>
            <span>Policy View</span>
            <strong>ACT inference</strong>
          </div>
          <div className="detection-frame">
            <i className="box-a" />
            <i className="box-b" />
            <i className="path-line" />
          </div>
          <small>28.4ms avg latency</small>
        </div>
      </div>
    </Panel>
  );
}

function LiveSensorRow({
  icon: Icon,
  name,
  detail,
  value,
  metric,
  fallbackValue,
  fallbackUnit = '',
}: {
  icon: typeof Camera;
  name: string;
  detail: string;
  value: string;
  metric: MetricSeries;
  fallbackValue: string;
  fallbackUnit?: string;
}) {
  const live = useLiveSeries(name, fallbackValue, fallbackUnit);

  return (
    <div className="sensor-row">
      <Icon size={16} />
      <div>
        <strong>{name}</strong>
        <span>{detail}</span>
      </div>
      <StatusBadge>{value}</StatusBadge>
      <Sparkline metric={metric} values={live.values} min={live.min} max={live.max} />
    </div>
  );
}

function SensorActuatorPanel() {
  const [tab, setTab] = useState<'Sensors' | 'Actuators'>('Sensors');

  return (
    <Panel className="side-panel">
      <div className="segmented-control">
        {(['Sensors', 'Actuators'] as const).map((name) => (
          <button className={tab === name ? 'active' : ''} onClick={() => setTab(name)} key={name}>
            {name}
          </button>
        ))}
      </div>
      {tab === 'Sensors' ? (
        <div className="sensor-list">
          {sensors.map(({ name, detail, value, icon, fallbackValue, fallbackUnit }, index) => {
            const metric = [...simulation.keyMetrics, ...physicalRun.telemetry, ...extraTelemetryMetrics][index];
            const Icon = icon ? sensorIconMap[icon] : Activity;
            return (
              <LiveSensorRow
                icon={Icon}
                name={name}
                detail={detail}
                value={value}
                metric={metric}
                fallbackValue={fallbackValue}
                fallbackUnit={fallbackUnit}
                key={name}
              />
            );
          })}
        </div>
      ) : (
        <div className="sensor-list">
          {actuatorRows.map(([name, value, unit, status], index) => {
            const metric = extraTelemetryMetrics[index % extraTelemetryMetrics.length];
            return (
              <LiveSensorRow
                icon={Box}
                name={name}
                detail={`${value} ${unit}`}
                value={status}
                metric={metric}
                fallbackValue={value}
                fallbackUnit={unit}
                key={name}
              />
            );
          })}
        </div>
      )}
    </Panel>
  );
}

function SubTabs<T extends string>({
  tabs,
  active,
  setActive,
}: {
  tabs: readonly T[];
  active: T;
  setActive: (tab: T) => void;
}) {
  return (
    <div className="section-tabs">
      {tabs.map((tab) => (
        <button className={active === tab ? 'active' : ''} onClick={() => setActive(tab)} key={tab}>
          {tab}
        </button>
      ))}
    </div>
  );
}

function ServoValue({
  profile,
  value,
  unit,
}: {
  profile: string;
  value: number;
  unit: string;
}) {
  const live = useLiveSeries(profile, `${value}`, unit, 22);
  return (
    <span className="live-number">
      {live.displayValue}
      <small>{live.unit}</small>
    </span>
  );
}

function ServoHealthTable() {
  return (
    <Panel className="servo-health-panel">
      <PanelHeader title="STS3215 Servo Health" meta="1Mbps TTL bus, 9 detected servos, live simulated feedback" />
      <div className="servo-table">
        <div className="servo-row servo-head">
          <span>ID</span>
          <span>Name</span>
          <span>Position / speed</span>
          <span>Load</span>
          <span>Temp</span>
          <span>Voltage</span>
          <span>Current</span>
          <span>Status</span>
        </div>
        {servoStates.map((servo) => {
          const isWheel = servo.name.includes('wheel');
          const positionProfile = servo.name === 'gripper' ? 'gripper_mm' : isWheel ? `${servo.name} RPM` : `${servo.name}_deg`;
          const positionUnit = servo.name === 'gripper' ? 'mm' : isWheel ? 'RPM' : 'deg';
          return (
            <div className="servo-row" key={servo.id}>
              <strong>{servo.id}</strong>
              <span>{servo.name}</span>
              <ServoValue profile={positionProfile} value={servo.positionDeg} unit={positionUnit} />
              <ServoValue profile={`${servo.name} load`} value={servo.loadPct} unit="%" />
              <ServoValue profile={`${servo.name} temp`} value={servo.temperatureC} unit="°C" />
              <ServoValue profile="servo_voltage_v" value={servo.voltageV} unit="V" />
              <ServoValue profile={`${servo.name} current`} value={servo.currentMa} unit="mA" />
              <StatusBadge>{servo.status}</StatusBadge>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

function WheelOdometryPanel() {
  const left = useLiveSeries('wheel_rpm', `${wheelOdometry.leftRpm}`, 'RPM', 18);
  const back = useLiveSeries('left_wheel RPM', `${wheelOdometry.backRpm}`, 'RPM', 18);
  const right = useLiveSeries('right_wheel RPM', `${wheelOdometry.rightRpm}`, 'RPM', 18);
  const velocity = useLiveSeries('Base velocity', `${wheelOdometry.linearVelocity}`, 'm/s', 18);

  return (
    <div className="odometry-panel">
      <div className="odometry-svg-wrap">
        <svg className="odometry-svg" viewBox="0 0 220 180" aria-label="Top-down 3-wheel odometry">
          <polygon points="110,30 42,140 178,140" />
          <circle cx="110" cy="72" r="24" />
          <g className="wheel-vector left">
            <rect x="31" y="126" width="30" height="14" />
            <path d="M46 124v-42" />
          </g>
          <g className="wheel-vector back">
            <rect x="95" y="148" width="30" height="14" />
            <path d="M110 146v-34" />
          </g>
          <g className="wheel-vector right">
            <rect x="159" y="126" width="30" height="14" />
            <path d="M174 124v-46" />
          </g>
          <path className="heading-vector" d="M110 72l38 -34" />
        </svg>
      </div>
      <div className="odometry-stats">
        <span>X position<strong>{wheelOdometry.x.toFixed(2)} m</strong></span>
        <span>Y position<strong>{wheelOdometry.y.toFixed(2)} m</strong></span>
        <span>Heading<strong>{wheelOdometry.headingDeg.toFixed(1)}°</strong></span>
        <span>Linear velocity<strong>{velocity.displayValue} m/s</strong></span>
        <span>Angular velocity<strong>{wheelOdometry.angularVelocityDegS}°/s</strong></span>
        <span>Wheel RPM<strong>{left.displayValue} / {back.displayValue} / {right.displayValue}</strong></span>
      </div>
    </div>
  );
}

function MissionSignalCard({
  label,
  profile,
  value,
  unit,
  metric,
  tone = 'red',
}: {
  label: string;
  profile: string;
  value: string;
  unit: string;
  metric: MetricSeries;
  tone?: 'red' | 'green' | 'blue' | 'amber';
}) {
  const live = useLiveSeries(profile, value, unit, 28);
  const numeric = Number.parseFloat(live.displayValue);
  const progress = Number.isFinite(numeric) ? ((numeric - live.min) / Math.max(live.max - live.min, 0.001)) * 100 : 0;

  return (
    <div className={`mission-signal-card tone-${tone}`}>
      <span>{label}</span>
      <strong>
        {live.displayValue}
        <small>{live.unit}</small>
      </strong>
      <Sparkline metric={metric} values={live.values} min={live.min} max={live.max} />
      <i><b style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} /></i>
    </div>
  );
}

function MissionSignalPanel() {
  const lanes: Array<[string, string, string, number]> = [
    ['ACT policy', '30Hz action stream', 'Nominal', 82],
    ['Servo bus', '1Mbps TTL / 9 devices', 'Nominal', 88],
    ['Camera ingest', '2x USB RGB feeds', 'Live', 96],
    ['Evidence capture', 'video + telemetry + metadata', 'Recording', 74],
  ];

  return (
    <div className="mission-signal-panel">
      <div className="mission-signal-grid">
        <MissionSignalCard label="Control loop" profile="control_loop_ms" value="33.6" unit="ms" metric={extraTelemetryMetrics[0]} tone="blue" />
        <MissionSignalCard label="Inference" profile="inference_ms" value="28.4" unit="ms" metric={physicalRun.telemetry[3]} tone="green" />
        <MissionSignalCard label="Servo rail" profile="servo_voltage_v" value="12.1" unit="V" metric={extraTelemetryMetrics[2]} tone="amber" />
        <MissionSignalCard label="Current draw" profile="current_a" value="3.2" unit="A" metric={simulation.keyMetrics[2]} />
      </div>
      <div className="signal-lanes">
        {lanes.map(([name, detail, status, progress]) => (
          <div className="signal-lane" key={name}>
            <div>
              <strong>{name}</strong>
              <span>{detail}</span>
            </div>
            <StatusBadge>{status}</StatusBadge>
            <i><b style={{ width: `${progress}%` }} /></i>
          </div>
        ))}
      </div>
    </div>
  );
}

function MissionView() {
  return (
    <div className="page-grid mission-grid">
      <Panel className="process-panel">
        <PanelHeader title="Validation Workflow" meta="Happy-path process from uploaded workload to delivered readiness evidence" />
        <ProcessMap nodes={processNodes} />
      </Panel>
      <SimulationViewport />
      <Panel className="mission-center">
        <PanelHeader title="Mission Outputs" meta="Signal quality, policy timing, servo power, and task execution" />
        <MissionSignalPanel />
        <DataTableForActuators />
        <div className="linear-stack">
          <LinearMetric label="Task progress" value="23" unit="/25" progress={92} />
          <LinearMetric label="Grasp success" value="91" unit="%" progress={91} tone="green" />
          <LinearMetric label="Battery voltage" value="12.1" unit="V" progress={82} tone="blue" />
        </div>
      </Panel>
      <div className="mission-right">
        <SensorActuatorPanel />
        <Panel>
          <PanelHeader title="Robot State & Odometry" meta="LeKiwi 3-wheel base, pose, orientation, and servo bus state" />
          <WheelOdometryPanel />
        </Panel>
      </div>
    </div>
  );
}

function ProjectSetupView() {
  const [template, setTemplate] = useState(projectTemplates[0][0]);
  const [objective, setObjective] = useState('Validate readiness for Raspberry Pi 5 before hardware commitment.');

  return (
    <div className="page-grid project-grid">
      <Panel>
        <PanelHeader title="Create Validation Project" meta="Start from a template or blank workload package" />
        <div className="template-grid">
          {projectTemplates.map(([name, detail, status]) => (
            <button className={template === name ? 'active' : ''} onClick={() => setTemplate(name)} key={name}>
              <strong>{name}</strong>
              <span>{detail}</span>
              <StatusBadge>{status}</StatusBadge>
            </button>
          ))}
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Project Definition" meta="Customer-facing scope and chosen compute profile" />
        <div className="form-grid">
          <label>Project Name<span>{project.name}</span></label>
          <label>Robot Platform<span>{project.robot}</span></label>
          <label>Compute Profile<span>{project.computeTarget}</span></label>
          <label>Primary User<span>Arm solution architect / customer robotics engineer</span></label>
          <label className="wide">Validation Objective<span>{objective}</span></label>
        </div>
        <div className="inline-actions">
          <Button onClick={() => setObjective('Compare simulation and physical telemetry against Arm-ready edge compute criteria.')}>
            <SlidersHorizontal size={15} />Use Arm criteria
          </Button>
          <Button variant="primary"><Save size={15} />Create Project</Button>
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="PoC Scope Fit" meta="90-day demonstrator scope mapped to platform complexity" />
        <div className="linear-stack">
          <LinearMetric label="Workflow coverage" value="92" unit="%" progress={92} />
          <LinearMetric label="AWS readiness" value="78" unit="%" progress={78} tone="blue" />
          <LinearMetric label="Arm path clarity" value="86" unit="%" progress={86} tone="green" />
        </div>
      </Panel>
    </div>
  );
}

function WorkloadView() {
  return (
    <div className="page-grid workload-grid">
      <Panel>
        <PanelHeader title="Upload Workload" meta="Files that define software, policy, simulation scene, and validation criteria" action={<Button variant="primary"><Folder size={15} />Upload Files</Button>} />
        <DataTable columns={['File', 'Size', 'Purpose', 'Status']} rows={workloadFiles} columnWidths="1.3fr .6fr 1.4fr .7fr" />
      </Panel>
      <Panel>
        <PanelHeader title="Readiness Check" meta="Pre-simulation compatibility gate" />
        <DataTable columns={['Check', 'Status', 'Details']} rows={compatibilityChecks.map((check) => [check.name, check.status.toUpperCase(), check.details])} columnWidths="1fr .7fr 1.5fr" />
      </Panel>
      <Panel>
        <PanelHeader title="Workload Composition" meta="Package size and evidence payload budget" />
        <div className="linear-stack">
          {workloadComposition.map(([label, value, unit]) => (
            <BarMeter label={label as string} value={Number(value)} max={182} unit={unit as string} key={label as string} />
          ))}
        </div>
      </Panel>
    </div>
  );
}

function SceneConfigView() {
  const [variantCount, setVariantCount] = useState(25);

  return (
    <div className="page-grid scene-grid">
      <Panel>
        <PanelHeader title="Robot Task & Scene" meta="MuJoCo scene, task parameters, environment conditions, and criteria" />
        <DataTable columns={['Parameter', 'Value']} rows={sceneParameters} columnWidths="220px 1fr" />
        <div className="range-row">
          <span>Scenario variants</span>
          <input type="range" min="5" max="50" value={variantCount} onChange={(event) => setVariantCount(Number(event.target.value))} />
          <strong>{variantCount}</strong>
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Success Criteria" meta="Evidence captured for the final report" />
        <DataTable columns={['Metric', 'Threshold', 'Current', 'Status']} rows={validationThresholds} sortable columnWidths="1fr .8fr .7fr .6fr" />
      </Panel>
      <Panel>
        <Heatmap title="Scenario Coverage by Condition" data={scenarioMatrix} labels={['Nominal', 'Low light', 'Payload', 'Surface', 'Occlusion']} />
      </Panel>
    </div>
  );
}

function TrainingView() {
  const [mode, setMode] = useState<'import' | 'train'>('import');

  return (
    <div className="page-grid training-grid">
      <Panel>
        <PanelHeader title="Train or Import Model" meta="Priority remains validation; training is lightweight and optional" />
        <div className="segmented-control">
          <button className={mode === 'import' ? 'active' : ''} onClick={() => setMode('import')}>Import policy</button>
          <button className={mode === 'train' ? 'active' : ''} onClick={() => setMode('train')}>Lightweight training</button>
        </div>
        <DataTable columns={['Setting', 'Value']} rows={modelTrainingRows} columnWidths="220px 1fr" />
        <div className="inline-actions">
          <Button><Folder size={15} />Select Artifact</Button>
          <Button variant="primary"><Rocket size={15} />{mode === 'import' ? 'Validate Imported Policy' : 'Start Training Job'}</Button>
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Model Evidence" meta="Inputs and outputs retained for report traceability" />
        <div className="metric-grid compact">
          {extraTelemetryMetrics.map((metric) => (
            <LiveTelemetryMetric label={metric.label} value={metric.value} unit={metric.unit ?? ''} metric={metric} key={metric.label} />
          ))}
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Training / Import Quality Gates" meta="Small adaptation job remains secondary to validation" />
        <div className="linear-stack">
          <LinearMetric label="Dataset coverage" value="81" unit="%" progress={81} />
          <LinearMetric label="Policy confidence" value="91" unit="%" progress={91} tone="green" />
          <LinearMetric label="Export health" value="88" unit="%" progress={88} tone="blue" />
        </div>
        <Histogram title="Policy Inference Latency" buckets={latencyBuckets} />
      </Panel>
    </div>
  );
}

function OrchestrationView() {
  return (
    <div className="page-grid orchestration-grid">
      <Panel>
        <PanelHeader title="AWS Orchestration" meta="Prototype job control, storage, logging, and service handoffs" action={<Button variant="primary"><Rocket size={15} />Run Workflow</Button>} />
        <JobTimeline />
        <DataTable columns={['Job ID', 'Stage', 'Status', 'Elapsed']} rows={awsJobs} columnWidths="1fr 1.5fr .8fr .7fr" />
      </Panel>
      <Panel>
        <PanelHeader title="Architecture Services" meta="PoC service map with future Arm target slots" />
        <div className="service-map">
          {['Web UI', 'AWS Orchestration', 'MuJoCo Simulation Compute', 'Data Layer', 'Training / Import Layer', 'Validation Service', 'Target Compute Adapter', 'LeKiwi Physical Robot', 'Reporting Layer'].map((service) => (
            <div key={service}>{service}</div>
          ))}
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Cloud Resource Envelope" meta="Prototype budget and capacity signals" />
        <div className="linear-stack">
          <LinearMetric label="ECS capacity" value="68" unit="%" progress={68} />
          <LinearMetric label="S3 ingest" value="84" unit="%" progress={84} tone="green" />
          <LinearMetric label="CloudWatch" value="76" unit="%" progress={76} tone="blue" />
        </div>
      </Panel>
    </div>
  );
}

function PhysicalView() {
  return (
    <div className="page-grid physical-grid">
      <Panel>
        <PanelHeader title="Physical LeKiwi Validation" meta="Live execution stub plus telemetry replay comparison" action={<Button variant="primary"><Rocket size={15} />Preflight & Run</Button>} />
        <DataTable columns={['Check', 'Value', 'Status']} rows={physicalChecklist} columnWidths="1fr 1.4fr .7fr" />
      </Panel>
      <Panel>
        <PanelHeader title="Physical Monitor" meta="Surface data mirrors the simulated workload criteria" />
        <div className="metric-grid compact">
          {physicalRun.telemetry.map((metric) => (
            <LiveTelemetryMetric label={metric.label} value={metric.value} unit={metric.unit ?? ''} metric={metric} key={metric.label} />
          ))}
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Physical Risk Envelope" meta="Preflight status for a controlled robot run" />
        <RiskBars />
      </Panel>
    </div>
  );
}

function ReportView() {
  return (
    <div className="report-view">
      <div className="report-actions">
        <div>
          <h2>Readiness package</h2>
          <p>Exportable evidence bundle for customer review and Arm stakeholder alignment.</p>
        </div>
        <Button variant="primary"><Download size={15} />Export Full Report</Button>
      </div>
      <div className="page-grid report-grid">
        <Panel className="readiness-panel">
          <PanelHeader title="Executive Readiness Report" meta="Answers whether the stack can run acceptably on the selected compute profile" />
          <div className="readiness-verdict">
            <Check size={20} />
            <strong>{report.verdict}</strong>
            <p>{report.summary}</p>
          </div>
          <DataTable columns={['Metric', 'Threshold', 'Measured', 'Status']} rows={validationThresholds} sortable columnWidths="1fr .8fr .7fr .6fr" />
        </Panel>
        <Panel>
          <PanelHeader title="Recommendation" meta="Commercial and technical next step for Arm stakeholders" />
          <div className="recommendation">
            <strong>Proceed with controlled physical demo and Raspberry Pi 5 edge profile.</strong>
            <p>Use the evidence pack to show customers how Arm can reduce robotics hardware adoption risk before final silicon commitment.</p>
            <span>Future slots: Arm FVPs, Arm Virtual Hardware, Graviton, Raspberry Pi, physical Arm silicon.</span>
          </div>
        </Panel>
        <Panel>
          <PanelHeader title="Evidence Storage Breakdown" meta="Export bundle contents for customer and Arm stakeholders" />
          <StorageBars />
        </Panel>
      </div>
    </div>
  );
}

function HardwareView() {
  return (
    <div className="page-grid hardware-grid">
      <Panel className="hardware-layout">
        <PanelHeader
          title="Hardware Layout"
          meta="Device I/O and virtual harness mapping"
          action={<Button><Cable size={15} />Add Device</Button>}
        />
        <div className="hardware-flow">
          <DeviceGroup title="Sensors / Inputs" items={['Front Camera / USB0', 'Wrist Camera / USB1', 'IMU / I2C']} />
          <BusArrow label="USB / I2C" />
          <div className="board-card">
            <img src="/assets/raspberry-pi-5.jpg" alt="Raspberry Pi 5 target board" />
            <strong>Raspberry Pi 5</strong>
            <span>linux/arm64 target profile</span>
          </div>
          <BusArrow label="USB / UART" />
          <DeviceGroup title="Actuators / Outputs" items={['STS3215 IDs 1-6 / SO-101 arm', 'STS3215 ID 7 / left_wheel', 'STS3215 ID 8 / back_wheel', 'STS3215 ID 9 / right_wheel']} />
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="I/O Mapping" meta="Surface controls are mocked but stateful where relevant" action={<Button><Save size={15} />Save</Button>} />
        <DataTable columns={['Source', 'Interface', 'Target', 'Type']} rows={ioMappings} columnWidths="1fr .7fr 1fr .8fr" />
      </Panel>
    </div>
  );
}

function DeviceGroup({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="device-group">
      <span>{title}</span>
      {items.map((item) => <div key={item}>{item}</div>)}
    </div>
  );
}

function BusArrow({ label }: { label: string }) {
  return (
    <div className="bus-arrow">
      <span>{label}</span>
      <svg viewBox="0 0 120 24" aria-hidden="true">
        <path d="M4 12h106" />
        <path d="M101 5l9 7-9 7" />
      </svg>
    </div>
  );
}

function SoftwareView() {
  const [tab, setTab] = useState('Build');

  return (
    <div className="software-page">
      <div className="page-title">
        <div>
          <h1>2. Configure Software</h1>
          <p>Define the software stack, dependencies, and runtime configuration for the virtual device.</p>
        </div>
        <div>
          <Button><Save size={15} />Save Draft</Button>
          <Button variant="primary"><Rocket size={15} />Build & Launch Session</Button>
        </div>
      </div>
      <div className="software-grid">
        <Panel className="software-list">
          <PanelHeader title="Software Stack" meta="Containers that run on the virtual target" action={<Button variant="primary">Add Component</Button>} />
          <div className="component-list">
            {softwareComponents.map((component) => (
              <button className={component.name === 'lekiwi-core' ? 'active' : ''} key={component.name}>
                <Database size={16} />
                <span>
                  <strong>{component.name}</strong>
                  <small>{component.detail}</small>
                </span>
                <StatusBadge>{component.status}</StatusBadge>
              </button>
            ))}
          </div>
        </Panel>
        <Panel className="software-detail">
          <PanelHeader title="lekiwi-core" meta="Source, build, run, volumes, network, dependencies" />
          <div className="subtabs">
            {['General', 'Build', 'Run', 'Volumes', 'Network', 'Depends On'].map((name) => (
              <button className={tab === name ? 'active' : ''} onClick={() => setTab(name)} key={name}>{name}</button>
            ))}
          </div>
          <FormGrid tab={tab} />
        </Panel>
        <Panel className="software-summary">
          <PanelHeader title="Stack Summary" meta="5 components" />
          <div className="summary-list">
            {softwareComponents.map((component) => (
              <div key={component.name}>
                <span>{component.name}</span>
                <small>{component.tag}</small>
                <StatusBadge>{component.status}</StatusBadge>
              </div>
            ))}
          </div>
          <div className="linear-stack">
            <LinearMetric label="CPU" value="48" unit="%" progress={48} />
            <LinearMetric label="Memory" value="61" unit="%" progress={61} />
            <LinearMetric label="Storage" value="1.42" unit="GB" progress={42} />
          </div>
          <DependencyTree />
        </Panel>
      </div>
    </div>
  );
}

function DependencyTree() {
  return (
    <div className="dependency-tree">
      <h3>Dependencies</h3>
      <ul>
        <li>lekiwi-core
          <ul>
            <li>ros2-humble</li>
            <li>custom-drivers
              <ul>
                <li>web-telemetry</li>
              </ul>
            </li>
            <li>opencv</li>
          </ul>
        </li>
      </ul>
    </div>
  );
}

function FormGrid({ tab }: { tab: string }) {
  const rows = useMemo(() => {
    if (tab === 'Run') return [['Command', 'ros2 launch lekiwi_core pick_place.launch.py'], ['Restart Policy', 'on-failure'], ['Control Loop', '30 Hz / 33.3 ms target']];
    if (tab === 'Network') return [['ROS Domain ID', '42'], ['Bridge', 'webrtc-telemetry'], ['Ingress', 'HTTPS / WebSocket']];
    return [['Git Repository', 'https://github.com/lekiwi-ai/lekiwi-core.git'], ['Branch', 'main'], ['Dockerfile', 'Dockerfile'], ['Base Image', 'ubuntu:22.04'], ['Target Platform', 'linux/arm64']];
  }, [tab]);

  return (
    <div className="form-grid">
      {rows.map(([label, value]) => (
        <label key={label}>
          {label}
          <span>{value}</span>
        </label>
      ))}
      <label className="wide">
        Build Args
        <span>--build-arg ROS_DISTRO=humble&#10;--build-arg LEKIWI_HW=rpi5</span>
      </label>
    </div>
  );
}

function DataTableForActuators() {
  return <DataTable columns={['Signal', 'Value', 'Unit', 'Status']} rows={actuatorRows} columnWidths="1.3fr .6fr .6fr .8fr" />;
}

function TelemetryView() {
  const [tab, setTab] = useState<'Simulation' | 'Physical'>('Simulation');
  const metrics = tab === 'Simulation'
    ? [...simulation.keyMetrics, ...extraTelemetryMetrics]
    : [...physicalRun.telemetry, ...extraTelemetryMetrics.slice(0, 3)];

  return (
    <div className="telemetry-section">
      <SubTabs tabs={['Simulation', 'Physical'] as const} active={tab} setActive={setTab} />
      {tab === 'Physical' ? (
        <div className="connection-banner">
          <StatusBadge>Connected</StatusBadge>
          <span>IP <strong>{physicalRun.ipAddress}</strong></span>
          <span>WiFi <strong>{physicalRun.wifi}</strong></span>
          <span>Battery <strong>{physicalRun.battery}%</strong></span>
          <span>Uptime <strong>{physicalRun.uptime}</strong></span>
        </div>
      ) : null}
      <div className="sensor-health-row">
        {sensors.map((sensor) => (
          <div key={sensor.name}>
            <span>{sensor.name}</span>
            <strong>{sensor.value}</strong>
            <small>{sensor.detail}</small>
          </div>
        ))}
      </div>
      <div className="page-grid telemetry-page complex">
      <Panel className="topic-panel">
        <PanelHeader title="ROS 2 Topic Throughput" meta="Sensor and control stream rates used for evidence capture" />
        <DataTable columns={['Topic', 'Type', 'Rate', 'Throughput']} rows={topicRows} columnWidths="1.2fr 1.4fr .7fr .8fr" />
      </Panel>
      <Panel className="trend-panel">
        <PanelHeader title="Runtime Trends" meta="Live simulated values for demo surface controls" />
        <div className="metric-grid">
          {metrics.map((metric) => (
            <LiveTelemetryMetric label={metric.label} value={metric.value} unit={metric.unit ?? ''} metric={metric} key={metric.label} />
          ))}
        </div>
      </Panel>
      <Panel>
        <PanelHeader title="Simulated Telemetry Stream" meta="Scenario metadata, runtime performance, and ROS 2 topic evidence" />
        <DataTable columns={['Signal', 'Value', 'Unit', 'Status']} rows={telemetryRows} columnWidths="1.3fr .7fr .6fr .6fr" />
      </Panel>
      <ServoHealthTable />
      </div>
    </div>
  );
}

function ValidationView() {
  const [tab, setTab] = useState<'Validation' | 'Report' | 'Artifacts'>('Validation');

  if (tab === 'Report') {
    return (
      <div className="section-stack">
        <SubTabs tabs={['Validation', 'Report', 'Artifacts'] as const} active={tab} setActive={setTab} />
        <ReportView />
      </div>
    );
  }

  if (tab === 'Artifacts') {
    return (
      <div className="section-stack">
        <SubTabs tabs={['Validation', 'Report', 'Artifacts'] as const} active={tab} setActive={setTab} />
        <ArtifactsView />
      </div>
    );
  }

  return (
    <div className="validation-view section-stack">
      <SubTabs tabs={['Validation', 'Report', 'Artifacts'] as const} active={tab} setActive={setTab} />
      <div className="page-grid validation-grid">
        <Panel>
          <PanelHeader title="Compatibility Checks" meta="Happy-path validation evidence" />
          <DataTable columns={['Check', 'Status', 'Details']} rows={compatibilityChecks.map((check) => [check.name, check.status.toUpperCase(), check.details])} columnWidths="1fr .7fr 1.5fr" />
        </Panel>
        <Panel>
          <PanelHeader title="Simulation vs Physical Parity" meta={`Overall score ${report.parityScore}/100`} />
          <ParityTable metrics={report.metrics} />
        </Panel>
        <Panel>
          <PanelHeader title="Risk & Margin" meta="Readiness dimensions used for the final verdict" />
          <RiskBars compact />
        </Panel>
      </div>
    </div>
  );
}

function ParityTable({ metrics }: { metrics: ParityMetric[] }) {
  return (
    <DataTable
      columns={['Metric', 'Sim Avg', 'Physical Avg', 'Delta', 'Parity']}
      rows={metrics.map((metric) => [metric.metric, metric.sim, metric.physical, metric.delta, `${metric.parity}%`])}
      columnWidths="1.4fr .8fr .9fr .7fr .6fr"
    />
  );
}

function LogsView() {
  const parsedLogs = logs.map((line) => {
    const match = line.match(/^\[(?<time>[^\]]+)] (?<message>.*)$/);
    return { time: match?.groups?.time ?? '00:00:00', level: line.includes('passed') ? 'INFO' : 'DEBUG', message: match?.groups?.message ?? line };
  });

  return (
    <Panel className="logs-panel">
      <PanelHeader title="Session Logs" meta="Workflow orchestration, simulation, and physical replay events" />
      <div className="log-console">
        {parsedLogs.map((line) => (
          <p key={`${line.time}-${line.message}`}>
            <time>{line.time}</time>
            <span>{line.level}</span>
            <code>{line.message}</code>
          </p>
        ))}
      </div>
    </Panel>
  );
}

function ArtifactsView() {
  return (
    <Panel>
      <PanelHeader title="Evidence Artifacts" meta="Telemetry, video, scenario metadata, model artifacts, and report outputs" action={<Button><Download size={15} />Export Bundle</Button>} />
      <DataTable columns={['Artifact', 'Purpose', 'Location', 'Status']} rows={artifactRows} columnWidths="1.1fr 1.5fr 1.5fr .7fr" />
    </Panel>
  );
}

function ConfigureView() {
  const [tab, setTab] = useState<'Project' | 'Workload' | 'Scene' | 'Hardware' | 'Software'>('Project');
  const content = {
    Project: <ProjectSetupView />,
    Workload: <WorkloadView />,
    Scene: <SceneConfigView />,
    Hardware: <HardwareView />,
    Software: <SoftwareView />,
  }[tab];

  return (
    <div className="section-stack">
      <SubTabs tabs={['Project', 'Workload', 'Scene', 'Hardware', 'Software'] as const} active={tab} setActive={setTab} />
      {content}
    </div>
  );
}

function PipelineView() {
  const [tab, setTab] = useState<'Model' | 'Jobs' | 'Architecture'>('Model');
  return (
    <div className="section-stack">
      <SubTabs tabs={['Model', 'Jobs', 'Architecture'] as const} active={tab} setActive={setTab} />
      {tab === 'Model' ? <TrainingView /> : null}
      {tab === 'Jobs' ? <OrchestrationView /> : null}
      {tab === 'Architecture' ? (
        <div className="page-grid orchestration-grid">
          <Panel>
            <PanelHeader title="Validation Service Map" meta="AWS-hosted prototype layers and future Arm target adapter slots" />
            <div className="service-map">
              {['Web UI', 'AWS Orchestration', 'MuJoCo Simulation Compute', 'Data Layer', 'Training / Import Layer', 'Validation Service', 'Target Compute Adapter', 'LeKiwi Physical Robot', 'Reporting Layer'].map((service) => (
                <div key={service}>{service}</div>
              ))}
            </div>
          </Panel>
          <Panel>
            <PanelHeader title="Architecture Layers" meta="90-day demonstrator mapped to the broader Arm roadmap" />
            <DataTable
              columns={['Layer', 'PoC responsibility']}
              rows={[
                ['Robot / Device', 'LeKiwi physical endpoint and captured telemetry'],
                ['Arm Execution / Virtual SoC', 'Pluggable target adapter, Raspberry Pi 5 first'],
                ['Simulation / Digital Twin', 'MuJoCo task execution and scenario metadata'],
                ['Training / Validation', 'Policy import, validation thresholds, parity analysis'],
                ['Orchestration / Operations', 'AWS jobs, artifacts, logs, readiness export'],
              ]}
              columnWidths="1fr 1.8fr"
            />
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

function SettingsView() {
  return (
    <Panel>
      <PanelHeader title="Session Settings" meta="Prototype controls for demo state, evidence retention, and target adapter behavior" />
      <div className="form-grid">
        <label>ROS Domain ID<span>42</span></label>
        <label>Target Adapter<span>Raspberry Pi 5 / linux-arm64</span></label>
        <label>Evidence Retention<span>30 days</span></label>
        <label>Report Format<span>PDF + JSON bundle</span></label>
        <label className="wide">Future Arm Target Slots<span>Arm FVPs, Arm Virtual Hardware, Graviton, Raspberry Pi, physical Arm silicon</span></label>
      </div>
    </Panel>
  );
}

function LogsSection() {
  const [tab, setTab] = useState<'Session Logs' | 'Settings'>('Session Logs');
  return (
    <div className="section-stack">
      <SubTabs tabs={['Session Logs', 'Settings'] as const} active={tab} setActive={setTab} />
      {tab === 'Session Logs' ? <LogsView /> : <SettingsView />}
    </div>
  );
}

function PlaceholderView({ title }: { title: string }) {
  return (
    <Panel>
      <PanelHeader title={title} meta="Surface controls are wired for the prototype journey." />
      <div className="placeholder-grid">
        <Button variant="primary"><Save size={15} />Save</Button>
        <Button><ListChecks size={15} />Validate</Button>
        <Button><Download size={15} />Export</Button>
      </div>
    </Panel>
  );
}

function HeaderForView({ activeView }: { activeView: ViewKey }) {
  const titles: Record<ViewKey, string> = {
    mission: 'Mission Control',
    telemetry: 'Telemetry',
    validate: 'Validate',
    configure: 'Configure',
    pipeline: 'Pipeline',
    logs: 'Logs & Settings',
  };

  return (
    <div className="page-heading">
      <h1>{titles[activeView]}</h1>
      <p>{project.objective}</p>
    </div>
  );
}

function ActiveView({ activeView }: { activeView: ViewKey }) {
  if (activeView === 'mission') return <MissionView />;
  if (activeView === 'telemetry') return <TelemetryView />;
  if (activeView === 'validate') return <ValidationView />;
  if (activeView === 'configure') return <ConfigureView />;
  if (activeView === 'pipeline') return <PipelineView />;
  return <LogsSection />;
}

function TopBar({
  sessionState,
  setSessionState,
  onMenu,
}: {
  sessionState: SessionState;
  setSessionState: (state: SessionState) => void;
  onMenu: () => void;
}) {
  return (
    <header className="topbar">
      <div className="top-left">
        <button className="hamburger" onClick={onMenu} aria-label="Toggle navigation"><Menu size={18} /></button>
        <ArmLogo />
        <span className="product-name">Robotics Validation Workbench</span>
        <ChevronRight size={14} />
        <span>LeKiwi Demo</span>
        <ChevronRight size={14} />
        <strong>Session #1024</strong>
      </div>
      <div className="top-actions">
        <span className={`session-pill ${sessionState}`}>
          <i />
          {sessionState === 'running' ? 'Running' : sessionState === 'paused' ? 'Paused' : 'Stopped'}
        </span>
        <span className="session-time">{simulation.simTime}</span>
        <Button onClick={() => setSessionState(sessionState === 'paused' ? 'running' : 'paused')}>
          {sessionState === 'paused' ? <Play size={15} /> : <Pause size={15} />}
          {sessionState === 'paused' ? 'Resume' : 'Pause'}
        </Button>
        <Button variant="danger" onClick={() => setSessionState('stopped')}>
          <CircleStop size={15} />
          Stop
        </Button>
        <button className="icon-button" aria-label="Notifications">
          <Bell size={18} />
        </button>
        <div className="avatar">JD</div>
      </div>
    </header>
  );
}

function SideNav({ activeView, setActiveView, open }: { activeView: ViewKey; setActiveView: (view: ViewKey) => void; open: boolean }) {
  const groups: Array<'Operations' | 'Quality' | 'Setup' | 'System'> = ['Operations', 'Quality', 'Setup', 'System'];
  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <ArmLogo />
        <span>LeKiwi Platform</span>
      </div>
      <nav>
        {groups.map((group) => (
          <div className="nav-group" key={group}>
            <small>{group}</small>
            {navItems.filter((item) => item.group === group).map(({ key, label, icon: Icon }) => (
              <button className={activeView === key ? 'active' : ''} key={key} onClick={() => setActiveView(key)}>
                <Icon size={16} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-footer">
        <ArmLogo />
        <strong>Partner Enablement PoC</strong>
        <span>v0.1.0-demo</span>
      </div>
    </aside>
  );
}

export function App() {
  const [activeView, setActiveView] = useState<ViewKey>('mission');
  const [sessionState, setSessionState] = useState<SessionState>('running');
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="app-shell">
      <TopBar sessionState={sessionState} setSessionState={setSessionState} onMenu={() => setNavOpen((value) => !value)} />
      <div className="app-layout">
        <SideNav activeView={activeView} setActiveView={setActiveView} open={navOpen} />
        <main className="main-content">
          <HeaderForView activeView={activeView} />
          <ActiveView activeView={activeView} />
        </main>
      </div>
    </div>
  );
}
