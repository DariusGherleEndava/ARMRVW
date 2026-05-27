import {
  CompatibilityCheck,
  MetricSeries,
  PhysicalRun,
  ReadinessReport,
  ServoState,
  SimulationRun,
  ValidationProject,
  WheelOdometry,
  WorkflowStep,
} from './types';

export type HardwareSignalProfile = {
  min: number;
  max: number;
  baseline: number;
  amplitude: number;
  unit: string;
  precision: number;
};

export type SensorRow = {
  name: string;
  detail: string;
  value: string;
  icon?: 'camera' | 'imu' | 'drive' | 'servo' | 'power';
  fallbackValue: string;
  fallbackUnit?: string;
};

export const workflowSteps: WorkflowStep[] = [
  { id: 1, label: 'Project Setup', state: 'complete' },
  { id: 2, label: 'Compatibility Check', state: 'complete' },
  { id: 3, label: 'Simulation', state: 'complete' },
  { id: 4, label: 'Results', state: 'complete' },
  { id: 5, label: 'Deploy', state: 'active' },
  { id: 6, label: 'Report', state: 'pending' },
];

export const lekiwiHardware = {
  robot: 'LeKiwi SO-101 Arm + 3-Wheel Holonomic Base',
  compute: {
    target: 'Raspberry Pi 5 (8GB)',
    cpu: '4-core Arm Cortex-A76 @ 2.4GHz',
    memory: '8GB LPDDR4X',
    cpuUsagePolicyInference: '35-55%',
    memoryFullStack: '1.8-2.6GB',
    cpuTempNominal: '45-62 deg C',
    throttleTemp: '85 deg C',
    power: '5V/5A nominal, 5V/8A peak',
    wifiLatency: '8-25 ms',
    wifiSignal: '-55 to -70 dBm',
  },
  servoBus: {
    model: 'Feetech STS3215',
    count: 9,
    voltageNominal: '12V',
    voltageRange: '9.9-12.6V',
    stallTorque: '30 kg-cm at 12V',
    encoder: '12-bit magnetic, 4096 counts/rev, 0.088 deg/count',
    currentFeedback: '1 unit = 6.5mA',
    voltageFeedback: '1 unit = 0.1V',
    loadFeedback: '0-1000 = 0-100% torque output',
    bus: 'TTL serial at 1Mbps',
    normalCurrent: '150-400mA per active joint',
    idleCurrent: '80mA holding',
    nominalTemp: '35-55 deg C',
    overheatProtection: '>70 deg C',
  },
  battery: {
    type: 'USB-C PD 27W or 3S LiPo',
    nominalVoltage: '11.1V',
    fullVoltage: '12.6V',
    cutoffVoltage: '9.9V',
    normalCurrentDraw: '2.5-5.5A at 12V',
    estimatedRuntime: '45-90 minutes on 5000mAh 3S',
  },
};

export const motorMap = [
  { id: 1, name: 'shoulder_pan', role: 'arm', range: '+/-180 deg', typical: '+/-45 deg task envelope', baseline: 15.2, amplitude: 8, load: 28, current: 180 },
  { id: 2, name: 'shoulder_lift', role: 'arm', range: '-10 to +80 deg', typical: '20 to 60 deg during pick', baseline: 42.8, amplitude: 12, load: 56, current: 340 },
  { id: 3, name: 'elbow_flex', role: 'arm', range: '0 to +120 deg', typical: '30 to 90 deg during task', baseline: 67.3, amplitude: 15, load: 38, current: 270 },
  { id: 4, name: 'wrist_flex', role: 'arm', range: '+/-90 deg', typical: '+/-30 deg during task', baseline: -12.4, amplitude: 8, load: 18, current: 160 },
  { id: 5, name: 'wrist_roll', role: 'arm', range: '+/-180 deg', typical: 'rotates during object orientation', baseline: 88.1, amplitude: 20, load: 15, current: 140 },
  { id: 6, name: 'gripper', role: 'arm', range: '0-50 mm jaw opening', typical: '8.2 mm holding object', baseline: 8.2, amplitude: 4, load: 68, current: 390 },
  { id: 7, name: 'left_wheel', role: 'wheel', range: '0-140 rpm', typical: '65-85 rpm at 0.25 m/s', baseline: 71, amplitude: 8, load: 24, current: 220 },
  { id: 8, name: 'back_wheel', role: 'wheel', range: '0-140 rpm', typical: '65-85 rpm at 0.25 m/s', baseline: 68, amplitude: 8, load: 22, current: 205 },
  { id: 9, name: 'right_wheel', role: 'wheel', range: '0-140 rpm', typical: '65-85 rpm at 0.25 m/s', baseline: 74, amplitude: 8, load: 25, current: 230 },
];

export const project: ValidationProject = {
  name: 'LeKiwi Pick-and-Place v1.0',
  robot: lekiwiHardware.robot,
  computeTarget: lekiwiHardware.compute.target,
  workloadPackage: 'lekiwi_pick_place_can_v1',
  description:
    'Pick and place 3 cans using the SO-101 arm, dual USB cameras, STS3215 servo feedback, and ROS 2 control loops.',
  task: 'Pick-and-place 3 cans',
  scene: 'MuJoCo LeKiwi room, reflective tile floor, marker lane, 3 can objects',
  objective: 'Validate task completion, runtime stability, and sim-to-real parity before hardware commitment.',
};

export const compatibilityChecks: CompatibilityCheck[] = [
  { name: 'Compute Compatibility', status: 'passed', details: 'Raspberry Pi 5 8GB Arm Cortex-A76 profile supported' },
  { name: 'OS Compatibility', status: 'passed', details: 'linux/arm64 runtime with ROS 2 Humble and Raspberry Pi OS 64-bit mapped' },
  { name: 'Dependencies', status: 'passed', details: 'MuJoCo, OpenCV, ONNX Runtime, NumPy, and ROS 2 interfaces available' },
  { name: 'Camera Interfaces', status: 'passed', details: 'Front /dev/video0 and wrist /dev/video1 USB RGB cameras, 640x480@30fps represented' },
  { name: 'STS3215 Servo Bus', status: 'passed', details: '9 motors on 1Mbps TTL serial bus, IDs 1-9, 12-bit position feedback mapped' },
  { name: 'Arm Kinematics', status: 'passed', details: 'SO-101 joint ranges and typical operating envelopes validated' },
  { name: '3-Wheel Holonomic Base', status: 'passed', details: 'Medium-speed profile uses 0.25 m/s and 80-140 rpm wheel envelope' },
  { name: 'Power & Thermal', status: 'passed', details: '3S LiPo voltage, 3-6A draw, servo temps, and Pi throttle thresholds within limits' },
  { name: 'Network & I/O', status: 'passed', details: 'WiFi 5 latency 8-25ms plus USB, I2C, GPIO, and TTL serial paths mapped' },
];

const trend = (start: number, step: number) =>
  Array.from({ length: 18 }, (_, index) => Math.round((start + Math.sin(index * 0.72) * step + index * step * 0.16) * 10) / 10);

const series = (label: string, value: string, color: MetricSeries['color'], unit = '', start = 35, step = 6): MetricSeries => ({
  label,
  value,
  unit,
  color,
  trend: trend(start, step),
});

export const simulation: SimulationRun = {
  status: 'Running',
  simTime: '00:12:47',
  steps: '18,542',
  realTimeFactor: '1.01x',
  taskSuccessRate: 96,
  trajectoryTracking: 92,
  energyEfficiency: '3.2 A @ 12.1V',
  stability: 95,
  cpu: 43,
  memory: 27,
  voltage: '12.1 V',
  baseVelocity: '0.25 m/s',
  keyMetrics: [
    series('Task Success Rate', '96', 'green', '%', 54, 5),
    series('Trajectory Tracking', '92', 'cyan', '%', 48, 6),
    series('Servo Bus Current', '3.2', 'amber', 'A', 37, 7),
    series('Runtime Stability', '95', 'green', '%', 52, 4),
  ],
};

export const physicalRun: PhysicalRun = {
  target: 'LeKiwi physical robot',
  compute: lekiwiHardware.compute.target,
  ipAddress: '192.168.1.42',
  operationalMode: 'Autonomous',
  task: 'Pick-and-place 3 cans',
  uptime: '00:13:52',
  battery: 82,
  wifi: '-61 dBm',
  health: 'Good',
  telemetry: [
    series('Base velocity', '0.25', 'cyan', 'm/s', 34, 6),
    series('Drive motor avg', '71', 'cyan', 'RPM', 42, 9),
    series('Front camera', '29.8', 'cyan', 'fps', 49, 2),
    series('Inference latency', '28.4', 'green', 'ms', 40, 7),
    series('CPU', '43.2', 'green', '%', 45, 8),
    series('Battery', '82', 'green', '%', 58, 2),
  ],
};

export const sensors: SensorRow[] = [
  {
    name: 'Front Camera',
    detail: '640×480 @ 29.8fps  /dev/video0',
    value: 'Live',
    icon: 'camera',
    fallbackValue: '29.8',
    fallbackUnit: 'fps',
  },
  {
    name: 'Wrist Camera',
    detail: '640×480 @ 29.6fps  /dev/video1  180° rotated',
    value: 'Live',
    icon: 'camera',
    fallbackValue: '29.6',
    fallbackUnit: 'fps',
  },
  {
    name: 'Servo Bus',
    detail: 'TTL 1Mbps  9×STS3215  IDs 1–9',
    value: 'Nominal',
    icon: 'servo',
    fallbackValue: '12.1',
    fallbackUnit: 'V',
  },
  {
    name: 'IMU',
    detail: 'Pi onboard  accel+gyro  100Hz',
    value: 'Nominal',
    icon: 'imu',
    fallbackValue: '0.2',
    fallbackUnit: 'deg',
  },
  {
    name: 'Power Rail',
    detail: '12.1V  3.2A  38.4W',
    value: 'Stable',
    icon: 'power',
    fallbackValue: '12.1',
    fallbackUnit: 'V',
  },
];

export const telemetryRows = [
  ['/camera/front/image_raw', '29.8', 'Hz', 'OK'],
  ['/camera/wrist/image_raw', '29.6', 'Hz', 'OK'],
  ['/joint_states', '30.0', 'Hz', 'OK'],
  ['/cmd_vel', '30.0', 'Hz', 'OK'],
  ['/policy/action', '30.0', 'Hz', 'OK'],
  ['/control_loop/period_ms', '33.6', 'ms', 'OK'],
  ['/policy/inference_latency_ms', '28.4', 'ms', 'OK'],
  ['/servo_bus/voltage', '12.1', 'V', 'OK'],
  ['/servo_bus/temperature_max', '48.3', '°C', 'OK'],
  ['/compute/cpu_percent', '43.2', '%', 'OK'],
  ['/compute/memory_gb', '2.14', 'GB', 'OK'],
  ['/compute/cpu_temp', '57.8', '°C', 'OK'],
];

export const ioMappings = [
  ['/dev/video0', 'USB0', 'Front Camera', 'Video'],
  ['/dev/video1', 'USB1', 'Wrist Camera', 'Video'],
  ['/dev/ttyUSB0', 'USB2', 'STS3215 Servo Bus IDs 1-9', 'TTL Serial'],
  ['/dev/i2c-1', 'I2C', 'IMU', 'I2C'],
  ['GPIO 17', 'GPIO', 'Status LED', 'Digital Out'],
  ['GPIO 27', 'GPIO', 'Buzzer', 'Digital Out'],
  ['wlan0', 'WiFi 5', 'Operator laptop / ROS bridge', 'Network'],
];

export const actuatorRows = [
  ['arm/shoulder_pan', '15.2', 'deg', 'Nominal'],
  ['arm/shoulder_lift', '42.8', 'deg', 'In range'],
  ['arm/elbow_flex', '67.3', 'deg', 'In range'],
  ['arm/wrist_flex', '-12.4', 'deg', 'Nominal'],
  ['arm/wrist_roll', '88.1', 'deg', 'Nominal'],
  ['arm/gripper', '8.2', 'mm', 'Holding'],
  ['base/left_wheel', '71', 'RPM', 'Tracking'],
  ['base/back_wheel', '68', 'RPM', 'Tracking'],
  ['base/right_wheel', '74', 'RPM', 'Tracking'],
];

export const topicRows = [
  ['/camera/front/image_raw', 'sensor_msgs/Image', '29.8 Hz', '3.8 Mbps'],
  ['/camera/wrist/image_raw', 'sensor_msgs/Image', '29.6 Hz', '3.8 Mbps'],
  ['/joint_states', 'sensor_msgs/JointState', '30.0 Hz', '0.2 Mbps'],
  ['/cmd_vel', 'geometry_msgs/Twist', '30.0 Hz', '0.1 Mbps'],
  ['/policy/action', 'lekiwi/Action', '30.0 Hz', '0.1 Mbps'],
  ['/servo_bus/status', 'lekiwi/ServoBusStatus', '30.0 Hz', '0.4 Mbps'],
  ['/compute/cpu_percent', 'std_msgs/Float32', '2.0 Hz', '0.01 Mbps'],
];

export const servoStates: ServoState[] = [
  { id: 1, name: 'shoulder_pan', positionDeg: 15.2, loadPct: 28, temperatureC: 45.6, voltageV: 12.1, currentMa: 180, status: 'nominal' },
  { id: 2, name: 'shoulder_lift', positionDeg: 42.8, loadPct: 61, temperatureC: 48.3, voltageV: 12.1, currentMa: 340, status: 'nominal' },
  { id: 3, name: 'elbow_flex', positionDeg: 67.3, loadPct: 42, temperatureC: 47.1, voltageV: 12.1, currentMa: 270, status: 'nominal' },
  { id: 4, name: 'wrist_flex', positionDeg: -12.4, loadPct: 18, temperatureC: 42.8, voltageV: 12.1, currentMa: 160, status: 'nominal' },
  { id: 5, name: 'wrist_roll', positionDeg: 88.1, loadPct: 15, temperatureC: 41.9, voltageV: 12.1, currentMa: 140, status: 'nominal' },
  { id: 6, name: 'gripper', positionDeg: 8.2, loadPct: 68, temperatureC: 49.2, voltageV: 12.1, currentMa: 390, status: 'nominal' },
  { id: 7, name: 'left_wheel', positionDeg: 71, loadPct: 24, temperatureC: 43.1, voltageV: 12.1, currentMa: 220, status: 'nominal' },
  { id: 8, name: 'back_wheel', positionDeg: 68, loadPct: 22, temperatureC: 42.7, voltageV: 12.1, currentMa: 205, status: 'nominal' },
  { id: 9, name: 'right_wheel', positionDeg: 74, loadPct: 25, temperatureC: 43.6, voltageV: 12.1, currentMa: 230, status: 'nominal' },
];

export const wheelOdometry: WheelOdometry = {
  x: 1.23,
  y: -0.45,
  headingDeg: 18.4,
  linearVelocity: 0.25,
  angularVelocityDegS: 42,
  leftRpm: 71,
  backRpm: 68,
  rightRpm: 74,
};

export const physicalChecklist = [
  ['Robot IP', '192.168.1.42', 'Ready'],
  ['SSH Connection', 'pi@lekiwi.local  latency 12ms', 'Ready'],
  ['Servo Bus', '9×STS3215  IDs 1–9  all detected', 'Ready'],
  ['Battery', '12.4V  4800mAh  3S LiPo', 'Ready'],
  ['Front Camera', '/dev/video0  640×480  30fps', 'Ready'],
  ['Wrist Camera', '/dev/video1  640×480  30fps', 'Ready'],
  ['Joint Calibration', 'shoulder_pan…gripper all homed', 'Ready'],
  ['Wheel Calibration', 'left/back/right odometry aligned', 'Ready'],
  ['Policy Artifact', 'act_lekiwi_pickplace_v2.onnx', 'Ready'],
  ['Safety Operator', 'Human present for live run', 'Acknowledged'],
];

export const validationThresholds = [
  ['Task success rate', '>= 85%', '91%', 'Pass'],
  ['Policy inference avg', '<= 35ms', '28.4ms', 'Pass'],
  ['Control loop period', '<= 40ms', '33.6ms', 'Pass'],
  ['Servo temperature max', '<= 65°C', '48.3°C', 'Pass'],
  ['CPU utilization avg', '<= 70%', '43.2%', 'Pass'],
  ['Memory usage', '<= 5.0GB', '2.14GB', 'Pass'],
  ['Battery voltage min', '>= 10.5V', '12.1V', 'Pass'],
  ['Sim-to-real parity score', '>= 85', '91', 'Pass'],
];

const motorProfiles = Object.fromEntries(
  motorMap.flatMap((motor) => {
    const positionRange =
      motor.name === 'gripper'
        ? { min: 0, max: 50, unit: 'mm', precision: 0 }
        : motor.role === 'wheel'
          ? { min: 0, max: 145, unit: 'rpm', precision: 0 }
          : { min: -180, max: 180, unit: 'deg', precision: 0 };
    const base = [
      [
        `${motor.name} position`,
        {
          min: positionRange.min,
          max: positionRange.max,
          baseline: motor.baseline,
          amplitude: motor.amplitude,
          unit: positionRange.unit,
          precision: positionRange.precision,
        },
      ],
      [
        `${motor.name} load`,
        {
          min: 8,
          max: 62,
          baseline: motor.load,
          amplitude: Math.max(4, motor.load * 0.12),
          unit: '%',
          precision: 0,
        },
      ],
      [
        `${motor.name} temp`,
        {
          min: 35,
          max: 55,
          baseline: motor.role === 'wheel' ? 43 : 48,
          amplitude: motor.name === 'gripper' ? 4.5 : 3.2,
          unit: '°C',
          precision: 0,
        },
      ],
      [
        `${motor.name} current`,
        {
          min: 80,
          max: 400,
          baseline: motor.current,
          amplitude: 38,
          unit: 'mA',
          precision: 0,
        },
      ],
    ];

    if (motor.role === 'wheel') {
      base.push([
        `${motor.name} RPM`,
        {
          min: 60,
          max: 145,
          baseline: motor.baseline,
          amplitude: motor.amplitude,
          unit: 'rpm',
          precision: 0,
        },
      ]);
    }

    return base;
  }),
) as Record<string, HardwareSignalProfile>;

export const signalProfiles: Record<string, HardwareSignalProfile> = {
  Battery: { min: 64, max: 78, baseline: 74, amplitude: 1.2, unit: '%', precision: 0 },
  CPU: { min: 35, max: 55, baseline: 44, amplitude: 5.5, unit: '%', precision: 0 },
  Memory: { min: 22, max: 33, baseline: 30, amplitude: 1.8, unit: '%', precision: 0 },
  Temperature: { min: 45, max: 60, baseline: 56, amplitude: 3.5, unit: 'C', precision: 0 },
  'FPS Simulator': { min: 55, max: 60, baseline: 59, amplitude: 1.1, unit: 'fps', precision: 0 },
  Uptime: { min: 0, max: 60, baseline: 42, amplitude: 0.8, unit: '', precision: 0 },
  shoulder_pan_deg: { min: -90, max: 90, baseline: 15, amplitude: 8, unit: 'deg', precision: 1 },
  shoulder_lift_deg: { min: -10, max: 80, baseline: 42, amplitude: 12, unit: 'deg', precision: 1 },
  elbow_flex_deg: { min: 0, max: 120, baseline: 67, amplitude: 15, unit: 'deg', precision: 1 },
  wrist_flex_deg: { min: -90, max: 90, baseline: -12, amplitude: 8, unit: 'deg', precision: 1 },
  wrist_roll_deg: { min: -180, max: 180, baseline: 88, amplitude: 20, unit: 'deg', precision: 1 },
  gripper_mm: { min: 0, max: 50, baseline: 8, amplitude: 4, unit: 'mm', precision: 1 },
  servo_load_pct: { min: 0, max: 100, baseline: 42, amplitude: 15, unit: '%', precision: 0 },
  servo_temp_c: { min: 35, max: 70, baseline: 48, amplitude: 6, unit: '°C', precision: 0 },
  servo_voltage_v: { min: 10.8, max: 12.6, baseline: 12.1, amplitude: 0.2, unit: 'V', precision: 1 },
  servo_current_ma: { min: 80, max: 400, baseline: 240, amplitude: 45, unit: 'mA', precision: 0 },
  wheel_rpm: { min: 0, max: 140, baseline: 71, amplitude: 8, unit: 'RPM', precision: 0 },
  inference_ms: { min: 18, max: 38, baseline: 28, amplitude: 4, unit: 'ms', precision: 0 },
  control_loop_ms: { min: 29, max: 38, baseline: 33.6, amplitude: 2, unit: 'ms', precision: 1 },
  wifi_dbm: { min: -75, max: -45, baseline: -61, amplitude: 5, unit: 'dBm', precision: 0 },
  battery_v: { min: 9.9, max: 12.6, baseline: 12.1, amplitude: 0.1, unit: 'V', precision: 1 },
  current_a: { min: 1.5, max: 5.5, baseline: 3.2, amplitude: 0.6, unit: 'A', precision: 1 },
  'Task Success Rate': { min: 90, max: 98, baseline: 96, amplitude: 1.8, unit: '%', precision: 0 },
  'Trajectory Tracking': { min: 86, max: 96, baseline: 92, amplitude: 3.2, unit: '%', precision: 0 },
  'Servo Bus Current': { min: 3, max: 6, baseline: 4.2, amplitude: 0.55, unit: 'A', precision: 1 },
  'Runtime Stability': { min: 91, max: 98, baseline: 95, amplitude: 1.6, unit: '%', precision: 0 },
  'Base velocity': { min: 0.18, max: 0.34, baseline: 0.25, amplitude: 0.035, unit: 'm/s', precision: 2 },
  'Drive motor avg': { min: 73, max: 120, baseline: 83, amplitude: 11, unit: 'RPM', precision: 0 },
  'Front Camera': { min: 27.5, max: 30.2, baseline: 29.8, amplitude: 0.7, unit: 'fps', precision: 1 },
  'Front camera': { min: 27.5, max: 30.2, baseline: 29.8, amplitude: 0.7, unit: 'fps', precision: 1 },
  'Wrist Camera': { min: 27.2, max: 30.2, baseline: 29.6, amplitude: 0.8, unit: 'fps', precision: 1 },
  IMU: { min: -6, max: 6, baseline: 5.3, amplitude: 0.55, unit: 'deg', precision: 1 },
  '3-Wheel Drive': { min: 0.1, max: 0.4, baseline: 0.25, amplitude: 0.04, unit: 'm/s', precision: 2 },
  'Servo Bus': { min: 10.8, max: 12.6, baseline: 12.1, amplitude: 0.2, unit: 'V', precision: 1 },
  'Power Rail': { min: 9.9, max: 12.6, baseline: 12.1, amplitude: 0.1, unit: 'V', precision: 1 },
  'Servo Bus Health': { min: 9.9, max: 12.6, baseline: 12.1, amplitude: 0.18, unit: 'V', precision: 1 },
  'Battery / Power': { min: 9.9, max: 12.6, baseline: 12.1, amplitude: 0.22, unit: 'V', precision: 1 },
  'Inference latency': { min: 22, max: 35, baseline: 28, amplitude: 3.4, unit: 'ms', precision: 0 },
  'Control Loop Jitter': { min: 0.7, max: 5.5, baseline: 2.4, amplitude: 1.1, unit: 'ms', precision: 1 },
  'CPU Temp': { min: 45, max: 60, baseline: 56, amplitude: 3.3, unit: 'C', precision: 0 },
  'Servo Voltage': { min: 9.9, max: 12.6, baseline: 11.8, amplitude: 0.2, unit: 'V', precision: 1 },
  'Object Detection F1': { min: 0.82, max: 0.96, baseline: 0.91, amplitude: 0.04, unit: '', precision: 2 },
  'ROS Messages': { min: 310, max: 460, baseline: 386, amplitude: 38, unit: '/s', precision: 0 },
  'gripper opening': { min: 0, max: 50, baseline: 14, amplitude: 5, unit: 'mm', precision: 0 },
  ...motorProfiles,
};

export const extraTelemetryMetrics: MetricSeries[] = [
  { label: 'Control Loop Jitter', value: '2.4', unit: 'ms', color: 'cyan', trend: [21, 25, 18, 30, 27, 33, 22, 31] },
  { label: 'CPU Temp', value: '56', unit: 'C', color: 'amber', trend: [35, 38, 41, 39, 44, 47, 45, 49] },
  { label: 'Servo Voltage', value: '11.8', unit: 'V', color: 'green', trend: [48, 47, 48, 49, 47, 46, 47, 48] },
  { label: 'Object Detection F1', value: '0.91', unit: '', color: 'green', trend: [42, 44, 41, 47, 48, 45, 51, 50] },
  { label: 'ROS Messages', value: '386', unit: '/s', color: 'cyan', trend: [36, 34, 39, 45, 41, 47, 44, 50] },
  { label: 'left_wheel RPM', value: '86', unit: 'rpm', color: 'cyan', trend: [39, 42, 47, 43, 50, 52, 48, 55] },
  { label: 'back_wheel RPM', value: '73', unit: 'rpm', color: 'cyan', trend: [34, 37, 42, 39, 45, 47, 44, 49] },
  { label: 'right_wheel RPM', value: '91', unit: 'rpm', color: 'cyan', trend: [42, 45, 50, 47, 52, 55, 51, 57] },
];

export const report: ReadinessReport = {
  verdict: 'Ready',
  parityScore: 91,
  generatedAt: 'May 26, 2026 10:24',
  summary:
    'LeKiwi is ready for the selected Raspberry Pi 5 validation profile. ACT policy latency, 30Hz control-loop timing, STS3215 servo health, power draw, and sim-to-real parity are within the configured PoC envelope.',
  checks: [
    { label: 'Meets real-time control-loop requirements', status: 'Pass' },
    { label: 'CPU remains in expected 35-55% inference envelope', status: 'Pass' },
    { label: 'Memory use remains within 1.8-2.6GB full-stack range', status: 'Pass' },
    { label: 'Motor temperatures remain below 70 deg C protection threshold', status: 'Pass' },
    { label: '3S LiPo voltage remains above 9.9V cutoff', status: 'Pass' },
    { label: 'Physical run matches simulation within tolerance', status: 'Pass' },
  ],
  metrics: [
    { metric: 'Task Completion Time', sim: '14.2s', physical: '16.8s', delta: '+18.3%', parity: 87 },
    { metric: 'Grasp Success Rate', sim: '96%', physical: '91%', delta: '-5.2%', parity: 91 },
    { metric: 'Joint Trajectory RMSE', sim: '1.2deg', physical: '2.8deg', delta: '+1.6°', parity: 88 },
    { metric: 'End-effector Accuracy', sim: '3.1mm', physical: '7.4mm', delta: '+4.3mm', parity: 84 },
    { metric: 'Inference Latency avg', sim: '22.1ms', physical: '28.4ms', delta: '+28.5%', parity: 83 },
    { metric: 'Control Loop Jitter', sim: '1.2ms', physical: '3.8ms', delta: '+2.6ms', parity: 80 },
    { metric: 'Energy per Cycle', sim: '8.4Wh', physical: '11.2Wh', delta: '+33.3%', parity: 79 },
  ],
};

export const architectureLayers = [
  'Robot / Device Layer',
  'Arm Execution & Virtual SoC Layer',
  'Simulation & Digital Twin Layer',
  'Training, Validation & Model Layer',
  'Orchestration & Operations Layer',
  'Ecosystem & Partner Layer',
];
