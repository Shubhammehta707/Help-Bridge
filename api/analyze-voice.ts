import { createServerlessHandler } from "../src/serverlessHandler";

export const config = { maxDuration: 30 };

export default createServerlessHandler();
