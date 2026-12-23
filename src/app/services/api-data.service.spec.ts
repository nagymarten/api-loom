import { ApiDataService } from './api-data.service';
import { ApiDataService as StandaloneApiDataService } from './api-data.service.standalone';

[ApiDataService, StandaloneApiDataService].forEach((Service, index) => {
  describe(`clearing the selected document (service ${index + 1})`, () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => localStorage.clear());

    it('leaves nothing selected, so a later save cannot replace the document', () => {
      const apiData = new Service();
      const paths = { '/a': { get: { summary: 'A' } } };
      apiData.storeSwaggerSpec('Shop', { openapi: '3.0.0', paths });
      apiData.setSelectedSwaggerSpec('Shop');

      apiData.clearSelectedSwaggerSpec();
      apiData.clearCurrentSpec();
      apiData.updateSwaggerSpec(apiData.getSelectedSwaggerSpecValue()!);

      expect(apiData.getSelectedSwaggerKey()).toBeNull();
      expect(apiData.getSwaggerSpecByKey('Shop')!.paths).toEqual(paths);
    });
  });

  describe(`a full storage (service ${index + 1})`, () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => localStorage.clear());

    it('keeps the stored document and reports the refused save', () => {
      const apiData = new Service();
      const stored = { openapi: '3.0.0', info: { title: 'Old' }, paths: {} };
      apiData.storeSwaggerSpec('Shop', stored);
      apiData.setSelectedSwaggerSpec('Shop');
      let reported = 0;
      apiData.saveFailed$.subscribe(() => reported++);
      spyOn(Storage.prototype, 'setItem').and.throwError('QuotaExceededError');

      expect(() =>
        apiData.updateSwaggerSpec({ ...stored, info: { title: 'New' } }),
      ).toThrowError();

      expect(reported).toBe(1);
      expect(apiData.getSwaggerSpecByKey('Shop')).toEqual(stored);
    });

    it('stores the document only once', () => {
      const apiData = new Service();
      const spec = { openapi: '3.0.0', paths: {} };
      apiData.storeSwaggerSpec('Shop', spec);
      apiData.setSelectedSwaggerSpec('Shop');

      apiData.updateSwaggerSpec(spec);
      apiData.saveSwaggerSpecToStorage(spec);

      expect(Object.keys(localStorage).sort()).toEqual([
        'selectedSwaggerKey',
        'swaggerSpecs',
      ]);
    });
  });
});
