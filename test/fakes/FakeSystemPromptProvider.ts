import { SystemPromptProvider } from '../../src/application/ports/SystemPromptProvider';

export class FakeSystemPromptProvider implements SystemPromptProvider {
  constructor(private readonly prompt = 'Test system prompt') {}

  async load(): Promise<string> {
    return this.prompt;
  }
}
