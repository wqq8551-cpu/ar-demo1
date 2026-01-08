
export interface DeviceInfo {
  id: string;
  name: string;
  category: string;
  description: string;
  position: {
    x: number; // 0-100 percent of width
    y: number; // 0-100 percent of height
  };
}

export type InteractionType = 'tap' | 'swipe_up' | 'swipe_down' | 'swipe_left' | 'swipe_right' | 'press' | 'rotate' | 'none';

export interface TutorialStep {
  title: string;
  instruction: string;
  tip?: string;
  interactionType: InteractionType;
  position: {
    x: number; // 0-100 percent of width
    y: number; // 0-100 percent of height
  };
}

export interface DeviceTutorial {
  deviceName: string;
  summary: string;
  steps: TutorialStep[];
}

export enum AppState {
  IDLE = 'IDLE',
  CAMERA_OPEN = 'CAMERA_OPEN',
  IDENTIFYING = 'IDENTIFYING',
  SELECTING = 'SELECTING',
  LEARNING = 'LEARNING'
}
