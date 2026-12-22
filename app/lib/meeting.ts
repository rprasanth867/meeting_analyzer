export type MeetingAnalysis = {
  summary: string;
  keyPoints: string[];
  actionItems: Array<{
    title: string;
    owner: string;
  }>;
  deadlines: Array<{
    title: string;
    date: string;
    owner: string;
  }>;
};

export type ActionItem = MeetingAnalysis["actionItems"][number] & {
  id: string;
  completed: boolean;
};

export type Deadline = MeetingAnalysis["deadlines"][number] & {
  id: string;
};
