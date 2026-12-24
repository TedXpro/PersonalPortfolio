import { llms } from "../data/llms.js";

export const GET = ({ site }) => llms(site, false);
