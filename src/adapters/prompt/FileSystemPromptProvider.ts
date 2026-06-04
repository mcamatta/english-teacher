import { readFile } from 'fs/promises';
import { SystemPromptProvider } from '../../application/ports/SystemPromptProvider';

export class FileSystemPromptProvider implements SystemPromptProvider {
  private cached: string | null = null;

  constructor(private readonly filePath: string) {}

  async load(): Promise<string> {
    if (this.cached === null) {
      this.cached = await readFile(this.filePath, 'utf-8');
    }
    return this.cached;
  }
}
