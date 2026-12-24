import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { isEditing } from '../common/utils/is-editing';
import { sameContent } from '../common/utils/same-content';
import { ExtendedSwaggerSpec } from '../models/swagger.types';

/** Longer than the 300 ms after which some fields save. */
const TAKE_OVER_DELAY = 400;

@Injectable({
  providedIn: 'root',
})
export class ApiDataService implements OnDestroy {
  private swaggerSpecSubject = new BehaviorSubject<ExtendedSwaggerSpec | null>(
    this.getSwaggerSpecFromStorage(),
  );
  swaggerSpec$: Observable<ExtendedSwaggerSpec | null> =
    this.swaggerSpecSubject.asObservable();

  /** The open document as it was read, to tell what this tab changed since. */
  private openedSpec: ExtendedSwaggerSpec = { paths: {} };
  private takeOverTimer: ReturnType<typeof setTimeout> | undefined;
  private selectedSwaggerSpecSubject =
    new BehaviorSubject<ExtendedSwaggerSpec | null>(null);

  selectedSwaggerSpec$ = this.selectedSwaggerSpecSubject.asObservable();

  private selectedSwaggerKey: string | null =
    localStorage.getItem('selectedSwaggerKey') || null;

  private isInIndex = new BehaviorSubject<boolean>(true);
  isInIndex$ = this.isInIndex.asObservable();

  private saveFailedSubject = new Subject<void>();
  /** Emits when the browser refuses a write, which it does when the storage is full. */
  saveFailed$ = this.saveFailedSubject.asObservable();

  private changedElsewhereSubject = new Subject<void>();
  /** Emits when another tab changed the stored documents, and when this tab shows its change. */
  changedElsewhere$ = this.changedElsewhereSubject.asObservable();

  constructor() {
    if (this.selectedSwaggerKey) {
      this.setSelectedSwaggerSpec(this.selectedSwaggerKey);
    }
    window.addEventListener('storage', this.onStorage);
  }

  ngOnDestroy(): void {
    window.removeEventListener('storage', this.onStorage);
    clearTimeout(this.takeOverTimer);
  }

  // The browser sends this event only for changes of other tabs.
  private onStorage = ({ key }: StorageEvent): void => {
    // A cleared storage has no key.
    if (key !== null && key !== 'swaggerSpecs') return;
    this.takeOver();
    this.changedElsewhereSubject.next();
  };

  getSelectedSwaggerKey(): string | null {
    return this.selectedSwaggerKey;
  }

  updateSetInIndex(newValue: boolean) {
    this.isInIndex.next(newValue);
  }

  setSelectedSwaggerSpec(key: string): void {
    this.showStored(key);
    this.selectedSwaggerKey = key;
    if (this.getSwaggerSpecByKey(key)) {
      localStorage.setItem('selectedSwaggerKey', key);
    } else {
      console.warn(`No spec found for key: ${key}`);
    }
  }

  private showStored(key: string): void {
    clearTimeout(this.takeOverTimer);
    this.clearCurrentSpec();
    // Read twice, because the pages edit the object that they get.
    this.openedSpec = this.getSwaggerSpecByKey(key) ?? { paths: {} };
    this.selectedSwaggerSpecSubject.next(
      this.getSwaggerSpecByKey(key) ?? { paths: {} },
    );
  }

  /** Shows the change of another tab as soon as nothing is edited in this one. */
  private takeOver(wasIdle = false): void {
    clearTimeout(this.takeOverTimer);
    const key = this.selectedSwaggerKey;
    if (!key) return;
    const stored = this.getSwaggerSpecByKey(key) ?? { paths: {} };
    if (sameContent(stored, this.openedSpec)) return;

    const isIdle =
      !isEditing() &&
      sameContent(this.getSelectedSwaggerSpecValue(), this.openedSpec);
    if (isIdle && wasIdle) {
      this.showStored(key);
      this.changedElsewhereSubject.next();
    } else {
      this.takeOverTimer = setTimeout(
        () => this.takeOver(isIdle),
        TAKE_OVER_DELAY,
      );
    }
  }

  clearSelectedSwaggerSpec(): void {
    this.selectedSwaggerKey = null;
    localStorage.removeItem('selectedSwaggerKey');
  }

  getSelectedSwaggerSpec(): Observable<ExtendedSwaggerSpec | null> {
    return this.selectedSwaggerSpec$;
  }

  getSelectedSwaggerSpecValue(): ExtendedSwaggerSpec | null {
    return this.selectedSwaggerSpecSubject.value;
  }

  getSwaggerSpecByKey(key: string): ExtendedSwaggerSpec | null {
    const allSpecs = this.getAllSwaggerSpecs();
    return allSpecs[key] || null;
  }

  getAllSwaggerSpecs(): Record<string, ExtendedSwaggerSpec> {
    const swaggerSpecs = localStorage.getItem('swaggerSpecs');
    if (!swaggerSpecs) return {};

    try {
      return JSON.parse(swaggerSpecs);
    } catch (error) {
      console.error('Error parsing stored Swagger specs:', error);
      return {};
    }
  }

  deleteSwaggerSpecFromStorage(key: string): void {
    const allSpecs = this.getAllSwaggerSpecs();

    if (allSpecs[key]) {
      delete allSpecs[key];
      localStorage.setItem('swaggerSpecs', JSON.stringify(allSpecs));
    } else {
      console.warn(`Swagger spec with key '${key}' not found.`);
    }
  }

  updateSwaggerSpec(updatedSwaggerSpec: ExtendedSwaggerSpec): void {
    const key = this.selectedSwaggerKey;

    if (!key) {
      console.warn('No selected Swagger key found. Cannot update spec.');
      return;
    }

    // Storing it would bring back a document that another tab deleted.
    if (!this.getSwaggerSpecByKey(key)) {
      console.warn(`No spec found for key: ${key}`);
      this.showStored(key);
      return;
    }

    if (sameContent(updatedSwaggerSpec, this.openedSpec)) {
      this.takeOver(true);
      return;
    }

    this.storeSwaggerSpec(key, updatedSwaggerSpec);

    this.setSelectedSwaggerSpec(key);
  }

  getSwaggerSpec(): Observable<ExtendedSwaggerSpec | null> {
    return this.swaggerSpec$;
  }

  saveSwaggerSpecToStorage(_swaggerSpec: ExtendedSwaggerSpec): void {
    // updateSwaggerSpec() stores the document; a second copy here halved the space.
  }

  getSwaggerSpecFromStorage(): ExtendedSwaggerSpec | null {
    const swaggerSpecString = localStorage.getItem('swaggerSpec');

    if (swaggerSpecString) {
      try {
        return JSON.parse(swaggerSpecString) as ExtendedSwaggerSpec;
      } catch (error) {
        console.error('Error parsing stored Swagger spec:', error);
        return null;
      }
    }
    return null;
  }

  storeSwaggerSpec(key: string, swaggerSpec: ExtendedSwaggerSpec): void {
    const allSpecs = this.getAllSwaggerSpecs();

    allSpecs[key] = swaggerSpec;

    try {
      localStorage.setItem('swaggerSpecs', JSON.stringify(allSpecs));
    } catch (error) {
      this.saveFailedSubject.next();
      throw error;
    }
  }

  clearCurrentSpec(): void {
    this.swaggerSpecSubject.next({ paths: {} } as ExtendedSwaggerSpec);
    this.selectedSwaggerSpecSubject.next({ paths: {} });

    localStorage.removeItem('swaggerSpec');
  }

  // Standalone mode: Backend methods are no-ops (accept params but do nothing)
  saveSwaggerToDatabase(
    _filename?: string,
    _swaggerSpec?: ExtendedSwaggerSpec,
  ): void {
    console.info('📦 Standalone mode: Backend save disabled');
  }

  deleteSwaggerSpecFromDatabase(_id?: string): void {
    console.info('📦 Standalone mode: Backend delete disabled');
  }

  renameSwaggerSpecInDatabase(_id?: string, _newFilename?: string): void {
    console.info('📦 Standalone mode: Backend rename disabled');
  }

  updateSwaggerSpecInDatabase(
    _id?: string,
    _newSwagger?: ExtendedSwaggerSpec | null,
  ): void {
    console.info('📦 Standalone mode: Backend update disabled');
  }

  getAllSwaggerSpecsFromApi(): Observable<void> {
    console.info('📦 Standalone mode: Backend sync disabled');
    return new Observable((observer) => {
      observer.next();
      observer.complete();
    });
  }

  get allSwaggerSpecsFromApi(): Record<string, ExtendedSwaggerSpec> {
    return {};
  }

  getSwaggerSpecIdByKeyFromApi(_key?: string): string | null {
    return null;
  }
}
