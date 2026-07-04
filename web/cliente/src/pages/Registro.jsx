import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, storage, functions } from '@devoluciones/compartido/nucleo/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Plus, Trash2, UploadCloud, Info, AlertCircle, Loader2 } from 'lucide-react';

import { CAUSAS_DEVOLUCION } from '@devoluciones/compartido/nucleo/constantes';

const Registro = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorGlobal, setErrorGlobal] = useState('');
  const { executeRecaptcha } = useGoogleReCaptcha();

  // Estado de Cabecera
  const [cabecera, setCabecera] = useState({
    nit: '',
    razonSocial: '',
    responsable: '',
    telefono: '',
    correo: '',
    facturaFile: null
  });

  // Estado de Productos (al menos 1)
  const [productos, setProductos] = useState([
    { id: Date.now(), codigo: '', serial_of_the_item_lot: '', causa: '', descripcion: '', fotos: [] }
  ]);

  const handleCabeceraChange = (e) => {
    const { name, value } = e.target;
    setCabecera(prev => ({ ...prev, [name]: value }));
  };

  const handleFacturaChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorGlobal("La factura excede el límite de 5MB.");
        window.scrollTo(0, 0);
        e.target.value = null;
        return;
      }
      setCabecera(prev => ({ ...prev, facturaFile: file }));
    }
  };

  const addProducto = () => {
    setProductos(prev => [
      ...prev,
      { id: Date.now(), codigo: '', serial_of_the_item_lot: '', causa: '', descripcion: '', fotos: [] }
    ]);
  };

  const removeProducto = (id) => {
    if (productos.length === 1) return;
    setProductos(prev => prev.filter(p => p.id !== id));
  };

  const handleProductoChange = (id, field, value) => {
    setProductos(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const handleFotosChange = (id, e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    // Validar cantidad
    const product = productos.find(p => p.id === id);
    if (product.fotos.length + files.length > 3) {
      setErrorGlobal("Máximo 3 fotos por producto.");
      window.scrollTo(0, 0);
      return;
    }

    // Validar peso
    const validFiles = files.filter(f => {
      if (f.size > 3 * 1024 * 1024) {
        setErrorGlobal(`El archivo ${f.name} excede el límite de 3MB.`);
        window.scrollTo(0, 0);
        return false;
      }
      return true;
    });

    setProductos(prev => prev.map(p => {
      if (p.id === id) {
        return { ...p, fotos: [...p.fotos, ...validFiles].slice(0, 3) };
      }
      return p;
    }));
  };

  const removeFoto = (prodId, fotoIndex) => {
    setProductos(prev => prev.map(p => {
      if (p.id === prodId) {
        return { ...p, fotos: p.fotos.filter((_, idx) => idx !== fotoIndex) };
      }
      return p;
    }));
  };

  const validateForm = () => {
    if (!cabecera.nit || !cabecera.razonSocial || !cabecera.responsable || !cabecera.telefono || !cabecera.correo) {
      return "Todos los campos de datos básicos son obligatorios.";
    }
    if (!/^\S+@\S+\.\S+$/.test(cabecera.correo)) {
      return "El correo electrónico no es válido.";
    }
    if (!cabecera.facturaFile) {
      return "Debe adjuntar la factura de compra.";
    }
    for (let i = 0; i < productos.length; i++) {
      const p = productos[i];
      if (!p.codigo || !p.serial_of_the_item_lot || !p.causa || !p.descripcion) {
        return `Complete todos los campos obligatorios del producto #${i + 1}.`;
      }
      if (p.fotos.length === 0) {
        return `Debe adjuntar al menos 1 foto como evidencia para el producto #${i + 1}.`;
      }
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validateForm();
    if (error) {
      setErrorGlobal(error);
      window.scrollTo(0, 0);
      return;
    }
    setErrorGlobal('');
    setLoading(true);

    try {
      // 1. Subir factura a Storage
      const facturaFileName = `${Date.now()}_factura_${cabecera.facturaFile.name}`;
      const facturaPath = `facturas/${facturaFileName}`;
      const facturaRef = ref(storage, facturaPath);
      await uploadBytes(facturaRef, cabecera.facturaFile, { contentType: cabecera.facturaFile.type });
      const facturaUrl = facturaPath;

      // 2. Subir fotos de evidencias para cada producto
      const productosConUrls = [];
      for (const prod of productos) {
        const fotoUrls = [];
        for (let i = 0; i < prod.fotos.length; i++) {
          const file = prod.fotos[i];
          const fotoFileName = `${Date.now()}_prod_${prod.id}_evidencia_${i}_${file.name}`;
          const fotoPath = `evidencias/${fotoFileName}`;
          const fotoRef = ref(storage, fotoPath);
          await uploadBytes(fotoRef, file, { contentType: file.type });
          fotoUrls.push(fotoPath);
        }
        productosConUrls.push({
          codigo: prod.codigo,
          serial_of_the_item_lot: prod.serial_of_the_item_lot,
          causa: prod.causa,
          descripcion: prod.descripcion,
          fotos: fotoUrls
        });
      }

      // 3. Obtener token de reCAPTCHA
      if (!executeRecaptcha) {
        throw new Error("El sistema de seguridad (reCAPTCHA) aún no se ha cargado. Por favor, espere un momento y vuelva a intentarlo.");
      }
      const token = await executeRecaptcha('registro_devolucion');
      if (!token) {
        throw new Error("No se pudo obtener el token de seguridad. Por favor, intenta de nuevo.");
      }

      // 4. Crear expediente vía Cloud Function
      const devolucionData = {
        cabecera: {
          nit: cabecera.nit,
          razonSocial: cabecera.razonSocial,
          responsable: cabecera.responsable,
          telefono: cabecera.telefono,
          correo: cabecera.correo,
        },
        factura_url: facturaUrl,
        productos: productosConUrls,
        recaptchaToken: token
      };

      const registrarDevolucionFn = httpsCallable(functions, 'registrarDevolucion');
      const result = await registrarDevolucionFn(devolucionData);
      
      const docId = result.data.id;
      const docRef = doc(db, 'devoluciones', docId);

      // 5. Suscribirse a cambios del documento para esperar el numero_seguimiento asignado por Cloud Functions
      const trackingId = await new Promise((resolve, reject) => {
        let unsubscribe = onSnapshot(docRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.numero_seguimiento) {
              unsubscribe();
              resolve(data.numero_seguimiento);
            }
          }
        }, (err) => {
          unsubscribe();
          reject(err);
        });

        // Timeout de seguridad de 15 segundos
        setTimeout(() => {
          unsubscribe();
          reject(new Error("La asignación del código de seguimiento superó el tiempo límite de espera."));
        }, 15000);
      });

      navigate('/exito', { state: { trackingId } });
    } catch (err) {
      console.error(err);
      setErrorGlobal(err.message || "Error al enviar la solicitud. Intente de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {loading && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255, 255, 255, 0.9)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 9999 }}>
          <style>
            {`
              @keyframes spin-loader {
                from { transform: rotate(0deg); }
                to { transform: rotate(360deg); }
              }
            `}
          </style>
          <Loader2 size={64} color="var(--color-primary)" style={{ animation: 'spin-loader 1s linear infinite' }} />
          <h2 style={{ marginTop: '1.5rem', color: 'var(--color-primary)' }}>Procesando Solicitud...</h2>
          <p style={{ color: 'var(--color-text-muted)', marginTop: '0.5rem' }}>Subiendo evidencias y registrando la información. Por favor, no cierre esta ventana.</p>
        </div>
      )}
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem', color: 'var(--color-primary)' }}>Registrar Devolución</h2>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: '2rem' }}>Complete el formulario para solicitar la devolución de uno o varios productos asociados a la misma factura.</p>

      {errorGlobal && (
        <div style={{ padding: '1rem', backgroundColor: 'rgba(239, 68, 68, 0.1)', color: 'var(--color-error)', borderRadius: 'var(--radius-md)', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={20} />
          <strong>Error:</strong> {errorGlobal}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Sección de Datos Básicos */}
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3 style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>Datos del Cliente</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="form-group">
              <label className="form-label">NIT o Cédula *</label>
              <input type="text" name="nit" className="form-input" value={cabecera.nit} onChange={handleCabeceraChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Razón Social *</label>
              <input type="text" name="razonSocial" className="form-input" value={cabecera.razonSocial} onChange={handleCabeceraChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Nombre del Responsable *</label>
              <input type="text" name="responsable" className="form-input" value={cabecera.responsable} onChange={handleCabeceraChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Teléfono *</label>
              <input type="tel" name="telefono" className="form-input" value={cabecera.telefono} onChange={handleCabeceraChange} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Correo Electrónico *</label>
              <input type="email" name="correo" className="form-input" value={cabecera.correo} onChange={handleCabeceraChange} required />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1', marginTop: '1rem' }}>
              <label className="form-label">Factura de Compra (PDF, JPG, PNG - Máx. 5MB) *</label>
              <div style={{ border: '2px dashed var(--color-border)', padding: '2rem', textAlign: 'center', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--color-surface-hover)' }}>
                <input type="file" id="facturaUpload" accept=".pdf,image/jpeg,image/png" style={{ display: 'none' }} onChange={handleFacturaChange} />
                <label htmlFor="facturaUpload" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', color: 'var(--color-primary)' }}>
                  <UploadCloud size={32} />
                  <span>{cabecera.facturaFile ? cabecera.facturaFile.name : 'Haz clic para seleccionar archivo'}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Sección Dinámica de Productos */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.5rem', color: 'var(--color-text-main)' }}>Productos a Devolver</h3>
          <button type="button" onClick={addProducto} className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Plus size={18} /> Añadir Producto
          </button>
        </div>

        {productos.map((prod, index) => (
          <div key={prod.id} className="card" style={{ marginBottom: '1.5rem', borderLeft: '4px solid var(--color-primary)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
              <h4 style={{ color: 'var(--color-primary)' }}>Producto #{index + 1}</h4>
              {productos.length > 1 && (
                <button type="button" onClick={() => removeProducto(prod.id)} style={{ background: 'transparent', border: 'none', color: 'var(--color-error)', cursor: 'pointer', padding: '0.25rem' }}>
                  <Trash2 size={20} />
                </button>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  Código del Producto *
                  <span title="Búscalo en la etiqueta del producto o en la factura." style={{ cursor: 'help', color: 'var(--color-secondary)' }}><Info size={14} /></span>
                </label>
                <input type="text" className="form-input" value={prod.codigo} onChange={(e) => handleProductoChange(prod.id, 'codigo', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  Serial del Equipo / Lote *
                  <span title="Número de serie del producto." style={{ cursor: 'help', color: 'var(--color-secondary)' }}><Info size={14} /></span>
                </label>
                <input type="text" className="form-input" value={prod.serial_of_the_item_lot} onChange={(e) => handleProductoChange(prod.id, 'serial_of_the_item_lot', e.target.value)} required />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Causa de Devolución *</label>
                <select className="form-input" value={prod.causa} onChange={(e) => handleProductoChange(prod.id, 'causa', e.target.value)} required>
                  <option value="">Seleccione una causa</option>
                  {CAUSAS_DEVOLUCION.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Descripción de la Novedad *</label>
                <textarea className="form-input" rows="3" value={prod.descripcion} onChange={(e) => handleProductoChange(prod.id, 'descripcion', e.target.value)} required></textarea>
              </div>
              
              {/* Fotos por producto */}
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Evidencia Fotográfica (1 a 3 fotos) *</label>
                <input type="file" id={`fotos-${prod.id}`} multiple accept="image/jpeg,image/png" style={{ display: 'none' }} onChange={(e) => handleFotosChange(prod.id, e)} disabled={prod.fotos.length >= 3} />
                <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                  {prod.fotos.map((file, i) => (
                    <div key={i} style={{ position: 'relative', width: '80px', height: '80px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                      <img src={URL.createObjectURL(file)} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button type="button" onClick={() => removeFoto(prod.id, i)} style={{ position: 'absolute', top: 0, right: 0, background: 'rgba(239, 68, 68, 0.9)', color: 'white', border: 'none', borderRadius: '0 0 0 4px', cursor: 'pointer', padding: '2px' }}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                  {prod.fotos.length < 3 && (
                    <label htmlFor={`fotos-${prod.id}`} style={{ width: '80px', height: '80px', borderRadius: 'var(--radius-sm)', border: '2px dashed var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--color-primary)', backgroundColor: 'var(--color-surface-hover)' }}>
                      <Plus size={24} />
                    </label>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

        <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
          <button type="button" onClick={() => navigate('/')} className="btn btn-outline" disabled={loading}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" style={{ padding: '0.75rem 2rem', fontSize: '1.125rem' }} disabled={loading}>
            {loading ? 'Procesando...' : 'Enviar Solicitud'}
          </button>
        </div>
      </form>
    </div>
    </>
  );
};

export default Registro;
