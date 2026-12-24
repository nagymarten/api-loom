import { ExtendedSwaggerSpec } from '../models/swagger.types';
import { ApiDataService } from './api-data.service';
import { ApiDataService as StandaloneApiDataService } from './api-data.service.standalone';

[ApiDataService, StandaloneApiDataService].forEach((Service, index) => {
  describe(`a document in two tabs (service ${index + 1})`, () => {
    const titled = (title: string): ExtendedSwaggerSpec => ({
      openapi: '3.0.0',
      info: { title, version: '1' },
      paths: { '/a': { get: { summary: 'A' } } },
    });
    let apiData: ApiDataService;
    let setItem: jasmine.Spy;

    // Another tab writes past this service; the browser then sends an event here.
    const otherTab = (documents: Record<string, ExtendedSwaggerSpec>) => {
      localStorage.setItem('swaggerSpecs', JSON.stringify(documents));
      setItem.calls.reset();
    };
    const announce = (key: string | null = 'swaggerSpecs') =>
      window.dispatchEvent(new StorageEvent('storage', { key }));
    const shown = () => apiData.getSelectedSwaggerSpecValue()!;
    const documents = () => apiData.getAllSwaggerSpecs();
    const edit = (title: string) => {
      shown().info!.title = title;
      apiData.updateSwaggerSpec(shown());
    };
    const editField = () => {
      spyOn(document, 'hasFocus').and.returnValue(true);
      const active = spyOnProperty(document, 'activeElement', 'get');
      active.and.returnValue(document.createElement('input'));
      return () => active.and.returnValue(null);
    };
    const wait = (time = 2000) => jasmine.clock().tick(time);

    beforeEach(() => {
      jasmine.clock().install();
      localStorage.clear();
      localStorage.setItem(
        'swaggerSpecs',
        JSON.stringify({ Shop: titled('old') }),
      );
      apiData = new Service() as ApiDataService;
      apiData.setSelectedSwaggerSpec('Shop');
      setItem = spyOn(Storage.prototype, 'setItem').and.callThrough();
    });

    afterEach(() => {
      apiData.ngOnDestroy();
      jasmine.clock().uninstall();
      localStorage.clear();
    });

    it('opens a document that the other tab stored later', () => {
      otherTab({ Shop: titled('old'), New: titled('new') });

      apiData.setSelectedSwaggerSpec('New');

      expect(shown()).toEqual(titled('new'));
    });

    it('writes nothing when nothing changed', () => {
      apiData.updateSwaggerSpec(shown());

      expect(setItem).not.toHaveBeenCalled();
      expect(shown()).toEqual(titled('old'));
    });

    it('counts row ids as no change, but stores them with a change', () => {
      Object.assign(shown(), { 'x-myappika': { id: '1' } });
      apiData.updateSwaggerSpec(shown());
      expect(setItem).not.toHaveBeenCalled();

      edit('mine');
      expect(documents()['Shop']).toEqual(
        jasmine.objectContaining({ 'x-myappika': { id: '1' } }),
      );
    });

    it('takes over an edit of the other tab, and does not put the old one back', () => {
      otherTab({ Shop: titled('theirs') });
      announce();
      wait();

      expect(shown()).toEqual(titled('theirs'));
      apiData.updateSwaggerSpec(shown());
      expect(documents()).toEqual({ Shop: titled('theirs') });
    });

    it('shows the edit of the other tab when a save without a change comes first', () => {
      otherTab({ Shop: titled('theirs') });

      apiData.updateSwaggerSpec(shown());

      expect(setItem).not.toHaveBeenCalled();
      expect(shown()).toEqual(titled('theirs'));
    });

    it('emits once per edit and not for a write elsewhere', () => {
      const titles: unknown[] = [];
      apiData.selectedSwaggerSpec$.subscribe((spec) =>
        titles.push(spec?.info?.title),
      );

      otherTab({ Shop: titled('old'), Other: titled('other') });
      announce();
      announce('theme');
      wait();

      expect(titles).toEqual(['old']);
    });

    it('waits while a field is edited, until it is left', () => {
      const leave = editField();
      otherTab({ Shop: titled('theirs') });
      announce();
      wait();
      expect(shown()).toEqual(titled('old'));

      leave();
      wait();
      expect(shown()).toEqual(titled('theirs'));
    });

    it('waits while a popover is open', () => {
      const popover = document.createElement('div');
      popover.className = 'p-popover';
      document.body.append(popover);
      otherTab({ Shop: titled('theirs') });
      announce();
      wait();
      expect(shown()).toEqual(titled('old'));

      popover.remove();
      wait();
      expect(shown()).toEqual(titled('theirs'));
    });

    it('does not wait for a field that has the focus in a tab in the background', () => {
      editField();
      (document.hasFocus as jasmine.Spy).and.returnValue(false);
      otherTab({ Shop: titled('theirs') });
      announce();
      wait();

      expect(shown()).toEqual(titled('theirs'));
    });

    it('gives an edit time that is saved shortly after its field is left', () => {
      const leave = editField();
      otherTab({ Shop: titled('theirs') });
      announce();
      wait(300);

      leave();
      wait(300);
      expect(shown()).toEqual(titled('old'));
      edit('mine');
      wait();

      expect(shown()).toEqual(titled('mine'));
      expect(documents()).toEqual({ Shop: titled('mine') });
    });

    it('keeps an edit that could not be saved', () => {
      setItem.and.throwError('QuotaExceededError');
      expect(() => edit('mine')).toThrowError();
      setItem.and.callThrough();

      otherTab({ Shop: titled('theirs') });
      announce();
      wait();

      expect(shown()).toEqual(titled('mine'));
    });

    for (const key of ['swaggerSpecs', null]) {
      it(`shows an empty document once it is deleted, event key ${key}`, () => {
        otherTab({});
        announce(key);
        wait();
        expect(shown()).toEqual({ paths: {} });

        otherTab({ Shop: titled('back') });
        announce();
        wait();
        expect(shown()).toEqual(titled('back'));
      });
    }

    it('does not store a deleted document again', () => {
      otherTab({ Other: titled('other') });

      apiData.updateSwaggerSpec(shown());
      expect(setItem).not.toHaveBeenCalled();
      expect(shown()).toEqual({ paths: {} });

      apiData.updateSwaggerSpec(titled('mine'));
      expect(setItem).not.toHaveBeenCalled();
      expect(documents()).toEqual({ Other: titled('other') });
    });

    it('writes nothing when a key is opened that is not stored', () => {
      apiData.setSelectedSwaggerSpec('Missing');
      expect(shown()).toEqual({ paths: {} });

      apiData.updateSwaggerSpec(shown());
      apiData.updateSwaggerSpec(titled('mine'));

      expect(setItem).not.toHaveBeenCalled();
      expect(shown()).toEqual({ paths: {} });
    });

    it('takes nothing over without an open document', () => {
      apiData.clearSelectedSwaggerSpec();
      apiData.clearCurrentSpec();
      otherTab({ Shop: titled('theirs') });
      announce();
      wait();

      expect(shown()).toEqual({ paths: {} });
    });

    it('tells the sidebar about every change of the stored documents', () => {
      let told = 0;
      apiData.changedElsewhere$.subscribe(() => told++);

      otherTab({ Shop: titled('old'), Other: titled('other') });
      announce();
      announce('theme');

      expect(told).toBe(1);
    });
  });
});
