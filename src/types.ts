export type ReadinessVerdict = 'Ready' | 'Conditional' | 'Not Ready';

export type WorkflowStep = {
  id: number;
  label: string;
  state: 'complete' | 'active' | 'pending';
};

export type ValidationProject = {
  name: string;
  robot: string;
  computeTarget: string;
  workloadPackage: string;
  description: string;
  task: string;
  scene: string;
  objective: string;
};

export type CompatibilityCheck = {
  name: string;
  status: 'passed' | 'warning' | 'failed';
  details: string;
};

export type MetricSeries = {
  label: string;
  value: string;
  unit?: string;
  trend: number[];
  color: 'green' | 'cyan' | 'amber' | 'purple';
};

export type SimulationRun = {
  status: string;
  simTime: string;
  steps: string;
  realTimeFactor: string;
  taskSuccessRate: number;
  trajectoryTracking: number;
  energyEfficiency: string;
  stability: number;
  cpu: number;
  memory: number;
  voltage: string;
  baseVelocity: string;
  keyMetrics: MetricSeries[];
};

export type PhysicalRun = {
  target: string;
  compute: string;
  ipAddress: string;
  operationalMode: string;
  task: string;
  uptime: string;
  battery: number;
  wifi: string;
  health: string;
  telemetry: MetricSeries[];
};

export type ParityMetric = {
  metric: string;
  sim: string;
  physical: string;
  delta: string;
  parity: number;
};

export type ReadinessReport = {
  verdict: ReadinessVerdict;
  parityScore: number;
  generatedAt: string;
  summary: string;
  checks: Array<{ label: string; status: 'Pass' | 'Watch' | 'Fail' }>;
  metrics: ParityMetric[];
};

export type ServoState = {
  id: number;
  name: string;
  positionDeg: number;
  loadPct: number;
  temperatureC: number;
  voltageV: number;
  currentMa: number;
  status: 'nominal' | 'warning' | 'error';
};

export type WheelOdometry = {
  x: number;
  y: number;
  headingDeg: number;
  linearVelocity: number;
  angularVelocityDegS: number;
  leftRpm: number;
  backRpm: number;
  rightRpm: number;
};
