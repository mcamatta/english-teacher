export interface SystemPromptProvider {
  load(): Promise<string>;
}
