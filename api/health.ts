import { createServerlessHandler } from "../src/serverlessHandler";

export const config = { maxDuration: 10 };

export default createServerlessHandler();
