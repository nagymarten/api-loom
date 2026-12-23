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
});
