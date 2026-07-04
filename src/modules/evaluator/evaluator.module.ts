import { Module } from '@nitrostack/core';
import { EvaluatorTools } from './evaluator.tools.js';

@Module({
  name: 'evaluator',
  description: 'AI auditing and claim verification engine',
  controllers: [EvaluatorTools]
})
export class EvaluatorModule { }
