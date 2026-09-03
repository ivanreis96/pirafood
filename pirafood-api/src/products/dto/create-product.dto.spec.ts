import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateProductDto } from './create-product.dto';

describe('CreateProductDto', () => {
  it('passes validation for valid name, description, and positive price', async () => {
    const dto = plainToInstance(CreateProductDto, {
      name: '  X-Burguer  ',
      description: '  Delicioso x-burguer  ',
      priceInCents: 2500,
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.name).toBe('X-Burguer');
    expect(dto.description).toBe('Delicioso x-burguer');
    expect(dto.priceInCents).toBe(2500);
  });

  it('transforms empty or whitespace description to null or empty string', async () => {
    const dto = plainToInstance(CreateProductDto, {
      name: 'Refrigerante',
      description: '   ',
      priceInCents: 750,
    });

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
    expect(dto.description).toBeNull();
  });

  it('fails validation when name is empty or whitespace only', async () => {
    const dto = plainToInstance(CreateProductDto, {
      name: '   ',
      priceInCents: 1000,
    });

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('fails validation when priceInCents is zero or negative', async () => {
    const dtoZero = plainToInstance(CreateProductDto, {
      name: 'Pizza',
      priceInCents: 0,
    });
    const dtoNegative = plainToInstance(CreateProductDto, {
      name: 'Pizza',
      priceInCents: -500,
    });

    const errorsZero = await validate(dtoZero);
    const errorsNegative = await validate(dtoNegative);

    expect(errorsZero.length).toBeGreaterThan(0);
    expect(errorsNegative.length).toBeGreaterThan(0);
  });

  it('fails validation when priceInCents is not an integer', async () => {
    const dtoFloat = plainToInstance(CreateProductDto, {
      name: 'Suco',
      priceInCents: 12.5,
    });

    const errors = await validate(dtoFloat);
    expect(errors.length).toBeGreaterThan(0);
  });
});
