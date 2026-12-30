import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { type StorageMode, StorageModeService } from './core/services/storage-mode.service';

@Component({
  selector: 'app-root',
  imports: [AsyncPipe, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly storageModeService = inject(StorageModeService);

  readonly storageMode$ = this.storageModeService.mode$;

  setStorageMode(mode: StorageMode): void {
    this.storageModeService.setMode(mode);
  }
}
