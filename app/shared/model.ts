export type JobState = 'queued'|'running'|'paused'|'completed'|'failed'|'cancelled'|'interrupted'|'limit';
export interface Job {
 id:string;
 process:string;
 name:string;
 state:JobState;
 stage:string;
 done:number|null;
 total:number|null;
 created:number;
 updated:number;
}
