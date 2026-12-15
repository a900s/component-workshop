export type StudentIdentity = {
  classCode: string;
  seat: string;
  name: string;
};

export type MissionPlay =
  | {
      type: "drag_wire";
      parts?: string[];
      correctPairs: [string, string][];
      failHints?: Record<string, string>;
      winWhen: string;
      trap?: string;
    }
  | {
      type: "wire_then_angle";
      wirePairs: [string, string][];
      targetAngle: number;
      tolerance?: number;
      winWhen: string;
    }
  | {
      type: "label_pins";
      pins: string[];
      roles: Record<string, string>;
      winWhen: string;
      bonus?: string;
    }
  | {
      type: "wire_and_mix";
      wirePairs: [string, string][];
      targetColor: string;
      mixRule: Record<string, string>;
      winWhen: string;
    }
  | {
      type: "wire_and_toggle";
      wirePairs: [string, string][];
      logic: string;
      winWhen: string;
    };

export type Mission = {
  id: string;
  order: number;
  slide: number;
  component: string;
  title: string;
  template: string;
  objective: string;
  facts: string[];
  play: MissionPlay;
  classroom: {
    assignmentTitle: string;
    points: number;
  };
  asset: string;
};

export type Catalog = {
  project: string;
  title: string;
  scoring: {
    passScore: number;
    maxScore: number;
    attempts: string;
  };
  missions: Mission[];
};

export type ClearPayload = {
  missionId: string;
  classCode: string;
  seat: string;
  name: string;
  score: number;
  passed: boolean;
  detail?: Record<string, unknown>;
};
