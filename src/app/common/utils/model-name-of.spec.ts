import { ExtendedSwaggerSpec } from '../../models/swagger.types';
import { modelNameOf } from './models';

describe('modelNameOf', () => {
  const names = ['Pet', 'a/b', 'a~b', 'Page[Pet]', 'List«Pet»', '100%25', '5%'];
  const models = Object.fromEntries(names.map((name) => [name, {}]));
  const documents: Record<string, ExtendedSwaggerSpec> = {
    '#/definitions/': { swagger: '2.0', paths: {}, definitions: models },
    '#/components/schemas/': {
      openapi: '3.0.0',
      paths: {},
      components: { schemas: models },
    },
  };

  for (const [prefix, spec] of Object.entries(documents)) {
    for (const [pointer, name] of Object.entries({
      Pet: 'Pet',
      'a~1b': 'a/b',
      'a~0b': 'a~b',
      'a%7E1b': 'a/b',
      'Page[Pet]': 'Page[Pet]',
      'Page%5BPet%5D': 'Page[Pet]',
      'List%C2%ABPet%C2%BB': 'List«Pet»',
      '100%25': '100%25',
      '5%': '5%',
    })) {
      it(`finds ${name} from ${prefix}${pointer}`, () => {
        expect(modelNameOf(spec, prefix + pointer)).toBe(name);
      });
    }

    it(`finds no model for any other reference in ${prefix}`, () => {
      const others = Object.keys(documents).filter((key) => key !== prefix);
      for (const ref of [
        `${prefix}Cat`,
        `${prefix}Pet/properties/id`,
        `${prefix}toString`,
        `other.yaml${prefix}Pet`,
        `${others[0]}Pet`,
        undefined,
      ]) {
        expect(modelNameOf(spec, ref)).toBeUndefined();
      }
    });
  }

  it('finds no model without a document', () => {
    expect(modelNameOf(null, '#/components/schemas/Pet')).toBeUndefined();
  });
});
