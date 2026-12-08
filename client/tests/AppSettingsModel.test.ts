import { describe, expect, it } from 'vitest';
import {
  AppSettingsModel,
  DEFAULT_APP_SETTINGS,
  MemoryKeyValueStorage,
  SETTINGS_STORAGE_KEY,
} from '../assets/scripts/ui/shell/AppSettingsModel';

describe('F4 persisted app settings', () => {
  it('loads safe defaults when no state or malformed state exists', () => {
    const empty = new AppSettingsModel(new MemoryKeyValueStorage());
    expect(empty.state).toEqual({ ...DEFAULT_APP_SETTINGS, clearConfirmationPending: false });

    const storage = new MemoryKeyValueStorage();
    storage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ soundEnabled: 'yes', boardFlipped: 1, aiDifficulty: 9 }),
    );
    const malformed = new AppSettingsModel(storage);
    expect(malformed.state).toEqual({ ...DEFAULT_APP_SETTINGS, clearConfirmationPending: false });
  });

  it('persists sound, orientation and difficulty across model recreation', () => {
    const storage = new MemoryKeyValueStorage();
    const first = new AppSettingsModel(storage);
    first.setSoundEnabled(false);
    first.setBoardFlipped(true);
    first.setAiDifficulty(5);

    const recreated = new AppSettingsModel(storage);
    expect(recreated.state).toEqual({
      soundEnabled: false,
      boardFlipped: true,
      aiDifficulty: 5,
      clearConfirmationPending: false,
    });
  });

  it('does not clear anything without the explicit second confirmation', () => {
    const storage = new MemoryKeyValueStorage();
    const settings = new AppSettingsModel(storage);
    settings.setSoundEnabled(false);
    storage.setItem('xiangqi.save.1', '{"moves":[]}');
    storage.setItem('unrelated.app.key', 'keep-me');

    expect(settings.confirmClearData()).toBe(false);
    expect(storage.getItem(SETTINGS_STORAGE_KEY)).not.toBeNull();
    expect(storage.getItem('xiangqi.save.1')).not.toBeNull();

    settings.requestClearData();
    expect(settings.state.clearConfirmationPending).toBe(true);
    expect(settings.state.soundEnabled).toBe(false);
    expect(storage.getItem('xiangqi.save.1')).not.toBeNull();

    settings.cancelClearData();
    expect(settings.state.clearConfirmationPending).toBe(false);
    expect(settings.state.soundEnabled).toBe(false);
    expect(storage.getItem('xiangqi.save.1')).not.toBeNull();
  });

  it('clears only app-owned keys after confirm and resets settings', () => {
    const storage = new MemoryKeyValueStorage();
    const settings = new AppSettingsModel(storage);
    settings.setSoundEnabled(false);
    settings.setBoardFlipped(true);
    settings.setAiDifficulty(2);
    storage.setItem('xiangqi.save.1', '{"moves":[]}');
    storage.setItem('unrelated.app.key', 'keep-me');

    settings.requestClearData();
    expect(settings.confirmClearData()).toBe(true);
    expect(settings.state).toEqual({ ...DEFAULT_APP_SETTINGS, clearConfirmationPending: false });
    expect(storage.getItem(SETTINGS_STORAGE_KEY)).toBeNull();
    expect(storage.getItem('xiangqi.save.1')).toBeNull();
    expect(storage.getItem('unrelated.app.key')).toBe('keep-me');
  });
});
