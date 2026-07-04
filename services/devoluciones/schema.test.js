import { describe, it, expect } from 'vitest';
import { DevolucionSchema } from './index.js';

describe('DevolucionSchema', () => {
  it('should accept a valid devolucion payload', () => {
    const validData = {
      cabecera: {
        nit: '123456789',
        razonSocial: 'Empresa Falsa',
        responsable: 'Juan Perez',
        telefono: '3001234567',
        correo: 'juan@empresa.com'
      },
      factura_url: 'https://storage.googleapis.com/factura.pdf',
      productos: [
        {
          codigo: 'PROD-01',
          serial_of_the_item_lot: 'SN-001',
          causa: 'DAÑADO',
          descripcion: 'Vino roto',
          fotos: ['https://storage.googleapis.com/foto1.jpg']
        }
      ],
      recaptchaToken: 'token-secreto'
    };

    const result = DevolucionSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('should reject if required fields are missing', () => {
    const invalidData = {
      cabecera: {
        nit: '123456789'
        // Missing others
      },
      recaptchaToken: 'token-secreto'
    };

    const result = DevolucionSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('should reject if too many photos are provided', () => {
    const invalidData = {
      cabecera: {
        nit: '123456789',
        razonSocial: 'Empresa Falsa',
        responsable: 'Juan Perez',
        telefono: '3001234567',
        correo: 'juan@empresa.com'
      },
      factura_url: 'https://storage.googleapis.com/factura.pdf',
      productos: [
        {
          codigo: 'PROD-01',
          serial_of_the_item_lot: 'SN-001',
          causa: 'DAÑADO',
          descripcion: 'Vino roto',
          fotos: [
            'https://storage.googleapis.com/foto1.jpg',
            'https://storage.googleapis.com/foto2.jpg',
            'https://storage.googleapis.com/foto3.jpg',
            'https://storage.googleapis.com/foto4.jpg' // Demasiadas
          ]
        }
      ],
      recaptchaToken: 'token-secreto'
    };

    const result = DevolucionSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});
