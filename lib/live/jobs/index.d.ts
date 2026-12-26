export declare const JOB_ORDER: string[];

export declare function runCalendarJob(): Promise<{
  ok: true;
  file: string;
  count: number;
  updatedAt: number;
}>;

export declare function runFedJob(): Promise<{
  ok: true;
  file: string;
  rate: string;
  meetingsCount: number;
  updatedAt: number;
}>;

export declare function runFedWatchJob(): Promise<{
  ok: true;
  file: string;
  source: string;
  meetingsCount: number;
  updatedAt: number;
}>;

export declare function runSentimentJob(): Promise<{
  ok: true;
  file: string;
  pairsCount: number;
  summary: Record<string, string>;
  updatedAt: number;
}>;

export declare function runJobByName(name: string): Promise<{
  job: string;
  ms: number;
  ok: true;
  file: string;
  updatedAt: number;
  [k: string]: unknown;
}>;

export declare function runAllJobs(): Promise<{
  ok: boolean;
  ranAt: string;
  results: Record<
    string,
    {
      ok: boolean;
      ms: number;
      file?: string;
      error?: string;
      [k: string]: unknown;
    }
  >;
}>;
