/** Public types of the simulation engine. Everything has its unit in the comment or in a units table. */
import type { FlowKey } from '../data/equipment';
import type { DesignFlow } from '../data/balance';

export interface Controls {
  /** Total napier + dung + press mud, t/day */
  feedRate: number;
  /** Relative parts of the mix; the engine scales them to add up to feedRate */
  napierPart: number;
  dungPart: number;
  pressMudPart: number;
  /** Extra cotton stalk, t/day */
  cottonFeed: number;
  cottonPretreat: boolean;
  /** Set point, °C */
  digesterTemp: number;
  /** Target total retention time, days. See slurry.ts for how the plant reaches it */
  retentionDays: number;
  agitatorOn: boolean;
  /** % of normal speed */
  agitatorSpeed: number;
  /** H2S in raw gas at normal dosing air, ppm */
  h2sLevel: number;
  /** Dosing air, % of normal */
  airDosing: number;
  /** bar(g) */
  vpsaPressure: number;
  /** Feed gas compressor and high-pressure compressor allowed to run */
  compressorOn: boolean;
  /** Gas taken by upgrading, % of normal */
  compressorLoad: number;
  /** Delivery trucks come to collect cylinders */
  truckAvailable: boolean;
  /** Simulated seconds per real second. The engine only uses it to calm down what is displayed */
  timeSpeed: number;
}
export type ControlKey = keyof Controls;
export type NumberControl = { [K in ControlKey]: Controls[K] extends number ? K : never }[ControlKey];

export type FaultId =
  | 'digester-cooling' | 'acidification' | 'foaming' | 'agitator-failure' | 'saturated-carbon'
  | 'blocked-pipe' | 'stuck-vpsa-valve' | 'compressor-trip' | 'gas-leak';

/** 'running': cause still there. 'recovering': cause removed, plant not yet back to normal. 'over': back to normal. */
export type FaultStage = 'running' | 'recovering' | 'over';
export interface FaultRecord {
  readonly id: FaultId;
  /** Simulated seconds */
  readonly startedAt: number;
  stage: FaultStage;
  fixedAt: number | null;
  readonly actions: string[];
}
/** 'fix' removes the cause, 'helps' limits the damage, 'wrong' does not help or makes it worse, 'refused' was not possible. */
export type ResponseResult = 'fix' | 'helps' | 'wrong' | 'refused';

export type Severity = 'notice' | 'warning' | 'alarm';
export interface Alarm {
  readonly id: string;
  readonly severity: Severity;
  readonly message: string;
  /** Item to look at */
  readonly itemId: string;
  /** Other items with the same alarm */
  readonly also?: readonly string[];
  /** Simulated seconds when it came on */
  readonly time: number;
  /** Simulated seconds when it cleared, or null while active */
  clearedAt: number | null;
  /** How many times it has come on; quick repeats are counted instead of listed again */
  count: number;
}

export interface FlowReading {
  /** Averaged over about the last 1.5 seconds of viewing, in `unit` */
  value: number;
  readonly unit: DesignFlow['unit'];
  /** 0 to 1.5: how fast to animate this line. 1 = normal day (or full flow for lines that are normally idle) */
  fraction: number;
}
export type Flows = Record<FlowKey, FlowReading>;

export type VpsaStep = 'adsorption' | 'depressurise' | 'vacuum' | 'repressurise';
export interface VesselReading {
  readonly id: string;
  step: VpsaStep;
  /** 0 to 1 through the current step */
  stepProgress: number;
  /** bar(a) */
  pressure: number;
  /** Carbon dioxide held by the beads: 0 = refreshed by a good vacuum, 1 = full bed */
  loading: number;
  /** Shut off for repair */
  isolated: boolean;
  /** The whole unit stands still: all valves shut, pressure and beads stay as they were */
  stopped: boolean;
  /** Valve positions on the skid, open = true */
  valves: Record<'feed' | 'product' | 'blowdown' | 'vacuum' | 'repressurise', boolean>;
}

/** Speed 0 = stopped, 1 = normal. The renderer picks a calm visual speed and scales it by this. */
export interface MachineReading { running: boolean; speed: number }

export type Status = 'ok' | 'warn' | 'alarm';
export interface ItemReading {
  readonly label: string;
  readonly value: number | string;
  readonly unit: string;
  readonly status: Status;
}
