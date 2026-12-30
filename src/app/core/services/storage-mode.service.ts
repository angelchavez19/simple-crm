import { Injectable } from '@angular/core';
import { BehaviorSubject, type Observable } from 'rxjs';

export type StorageMode = 'localStorage' | 'indexedDb';

const STORAGE_MODE_KEY = 'crm.storage.mode';

@Injectable({ providedIn: 'root' })
export class StorageModeService {
  private readonly mode = new BehaviorSubject<StorageMode>(this.readInitialMode());

  readonly mode$: Observable<StorageMode> = this.mode.asObservable();

  get currentMode(): StorageMode {
    return this.mode.value;
  }

  setMode(mode: StorageMode): void {
    if (this.mode.value === mode) {
      return;
    }

    try {
      localStorage.setItem(STORAGE_MODE_KEY, mode);
    } catch {
      // Ignore storage write errors (e.g. private browsing restrictions)
    }

    this.mode.next(mode);
  }

  private readInitialMode(): StorageMode {
    try {
      const saved = localStorage.getItem(STORAGE_MODE_KEY);
      if (saved === 'localStorage' || saved === 'indexedDb') {
        return saved;
      }
    } catch {
      // Fallback to localStorage if reading fails
    }

    return 'localStorage';
  }
}
