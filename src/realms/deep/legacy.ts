// Typed entry point to the original engine (stitched together by vite.config.ts).
import { createDeepLegacy as raw } from 'virtual:deep-legacy';
import type { DeepAPI, DeepEnv } from './types';
export const createDeepLegacy = raw as (env: DeepEnv) => DeepAPI;
