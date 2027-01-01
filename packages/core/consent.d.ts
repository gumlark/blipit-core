export type ConsentAnswer = "yes"|"no"|"off";
export interface ConsentOptions {
  enabled:boolean;
  mode:"counts"|"recording";
  /** Only return true after an approved cleanup service acknowledges withdrawal. */
  withdraw?:()=>Promise<boolean>;
}
export declare function createConsent(win: Window, options?:ConsentOptions): {
 read():ConsentAnswer|undefined;
 write(answer:ConsentAnswer):void;
 subscribe(listener:()=>void):()=>void;
 refresh():void;
 dispose():void;
};
