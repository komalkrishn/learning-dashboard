// Vercel Node serverless entry point; provider secrets exist only in server env.
import {createGenieHandler} from '../server/genie.mjs';
export default createGenieHandler();
