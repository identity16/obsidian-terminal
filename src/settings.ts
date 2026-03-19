import { App, PluginSettingTab, Setting } from "obsidian";
import type TerminalPlugin from "./main";

export interface TerminalSettings {
  initCommand: string;
  idleTimeoutMin: number;
}

export const DEFAULT_SETTINGS: TerminalSettings = {
  initCommand: "",
  idleTimeoutMin: 30,
};

export class TerminalSettingTab extends PluginSettingTab {
  plugin: TerminalPlugin;

  constructor(app: App, plugin: TerminalPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Initial command")
      .setDesc(
        "Command to run when a new terminal session starts. e.g. clear && neofetch"
      )
      .addText((text) =>
        text
          .setPlaceholder("e.g. cd ~/projects && ls")
          .setValue(this.plugin.settings.initCommand)
          .onChange(async (value) => {
            this.plugin.settings.initCommand = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Idle timeout (minutes)")
      .setDesc(
        "Kill terminal session after this many minutes of being hidden. Set to 0 to disable."
      )
      .addText((text) =>
        text
          .setPlaceholder("30")
          .setValue(String(this.plugin.settings.idleTimeoutMin))
          .onChange(async (value) => {
            const num = parseInt(value, 10);
            if (!isNaN(num) && num >= 0) {
              this.plugin.settings.idleTimeoutMin = num;
              await this.plugin.saveSettings();
            }
          })
      );
  }
}
