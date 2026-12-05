import type { Request, Response } from "express";
import { createApp } from "../server";

let appPromise: ReturnType<typeof createApp> | undefined;

export function createServerlessHandler() {
  return async function handler(req: Request, res: Response) {
    appPromise ??= createApp();
    const app = await appPromise;
    await new Promise<void>((resolve, reject) => {
      const onFinished = () => {
        res.off("finish", onFinished);
        res.off("close", onFinished);
        resolve();
      };
      res.once("finish", onFinished);
      res.once("close", onFinished);

      try {
        app(req, res);
      } catch (error) {
        res.off("finish", onFinished);
        res.off("close", onFinished);
        reject(error);
      }
    });
  };
}
