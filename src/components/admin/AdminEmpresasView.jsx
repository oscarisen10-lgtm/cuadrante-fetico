import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Plus, X, ChevronDown } from 'lucide-react';
import { useAdminUsuarios, actualizarUsuariosEnMemoria } from '../../hooks/useAdminUsuarios';
import { useOtrasEmpresas, refrescarOtrasEmpresas, empresasAnadidas } from '../../hooks/useOtrasEmpresas';
import { agruparPorEmpresa } from '../../utils/adminUsuarios';
import { limpiarNombreEmpresa, esNombreDeAnged } from '../../constants/config';
import { anadirEmpresaALista, quitarEmpresaDeLista } from '../../services/firebaseService';
import { toast } from '../../services/toastBus';
import { PANEL } from './estilos';
import { CabeceraAdmin, EstadoLista, FilaUsuario } from './AdminUI';

const TITULO = "text-[10px] font-black uppercase tracking-widest text-slate-500 px-2";

/** Un nombre escrito a mano que aún no está en la lista, con su botón de añadir. */
function EmpresaNueva({ grupo, onAnadir, ocupado }) {
  const [editando, setEditando] = useState(false);
  const [nombre, setNombre] = useState(grupo.nombre);
  const n = grupo.usuarios.length;
  const limpio = limpiarNombreEmpresa(nombre);
  const valido = !!limpio && limpio.length <= 60 && !esNombreDeAnged(limpio);

  return (
    <div data-testid="empresa-nueva" className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-800 truncate">{grupo.nombre}</p>
          <p className="text-[10px] text-slate-500">{n === 1 ? '1 usuario' : `${n} usuarios`}</p>
        </div>
        {grupo.deAnged ? (
          <span className="text-[9px] font-black uppercase tracking-tight text-amber-700 text-right">Es de ANGED,<br />escrita a mano</span>
        ) : !editando && (
          <button onClick={() => { setNombre(grupo.nombre); setEditando(true); }} className="btn3d flex items-center gap-1 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white shrink-0" style={{ background: 'linear-gradient(180deg,#6366f1,#4f46e5)' }}>
            <Plus size={12} /> Añadir
          </button>
        )}
      </div>
      {editando && (
        <div className="flex flex-col gap-2">
          <label className="text-[9px] font-black uppercase tracking-widest text-slate-500" htmlFor={`nombre-${grupo.clave}`}>Nombre en la lista</label>
          <input
            id={`nombre-${grupo.clave}`}
            value={nombre}
            maxLength={60}
            onChange={(e) => setNombre(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 outline-none"
          />
          <p className="text-[10px] text-slate-500 leading-snug">
            {n === 1 ? 'A este usuario se le guardará' : `A estos ${n} usuarios se les guardará`} la empresa con este nombre.
          </p>
          <div className="flex gap-2">
            <button
              disabled={!valido || ocupado}
              onClick={() => onAnadir(grupo, limpio)}
              className="btn3d flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white disabled:opacity-40"
              style={{ background: 'linear-gradient(180deg,#6366f1,#4f46e5)' }}
            >
              Guardar en la lista
            </button>
            <button onClick={() => { setEditando(false); setNombre(grupo.nombre); }} className="px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 bg-slate-100">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Una empresa con sus usuarios, plegada. */
function EmpresaConUsuarios({ empresa, anadida, onAbrir }) {
  const [abierta, setAbierta] = useState(false);
  const n = empresa.usuarios.length;
  const etiqueta = empresa.tipo === 'convenio' ? 'Convenio' : anadida ? 'Añadida por ti' : null;
  return (
    <div className="border-b border-slate-100 last:border-0">
      <button onClick={() => setAbierta((v) => !v)} aria-expanded={abierta} className="w-full flex items-center gap-2 px-3 py-3 text-left">
        <span className="flex-1 min-w-0 text-xs font-bold text-slate-800 truncate">{empresa.nombre}</span>
        {etiqueta && <span className="text-[8px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 rounded-full px-2 py-1 shrink-0">{etiqueta}</span>}
        <span className="text-[11px] font-black text-slate-500 shrink-0 w-8 text-right">{n}</span>
        <ChevronDown size={14} className={`text-slate-300 shrink-0 transition-transform ${abierta ? 'rotate-180' : ''}`} />
      </button>
      {abierta && (
        <div className="pb-2">
          {empresa.usuarios.map((u) => <FilaUsuario key={u.uid} usuario={u} onAbrir={onAbrir} conEmpresa={false} />)}
        </div>
      )}
    </div>
  );
}

/**
 * AdminEmpresasView — modo admin, pestaña Empresas. Arriba, los nombres que la gente
 * ha escrito a mano en "Otra empresa" y aún no están en la lista: el admin los añade
 * (decisión de Óscar, 15-dic-2026) y desde entonces salen en el desplegable de todos.
 * Debajo, todas las empresas con sus usuarios, para abrir la ficha de cualquiera.
 */
export function AdminEmpresasView() {
  const navigate = useNavigate();
  const { usuarios, cargando, error, recargar } = useAdminUsuarios();
  const otras = useOtrasEmpresas();
  const [ocupado, setOcupado] = useState(false);
  const [quitando, setQuitando] = useState(null); // nombre pendiente de confirmar

  const grupos = useMemo(() => (usuarios ? agruparPorEmpresa(usuarios, otras) : null), [usuarios, otras]);
  const anadidas = empresasAnadidas();
  const abrir = (uid) => navigate(`/admin/usuario/${uid}`);

  const anadir = async (grupo, nombre) => {
    setOcupado(true);
    try {
      const aRenombrar = grupo.usuarios.filter((u) => u.company !== nombre).map((u) => u.uid);
      await anadirEmpresaALista(nombre, aRenombrar);
      actualizarUsuariosEnMemoria((lista) => lista.map((u) => (aRenombrar.includes(u.uid) ? { ...u, company: nombre } : u)));
      await refrescarOtrasEmpresas();
      toast(`«${nombre}» ya está en la lista.`, 'success');
    } catch (e) {
      toast(`No se pudo añadir: ${e?.message || 'error desconocido'}`, 'error');
    }
    setOcupado(false);
  };

  const quitar = async (nombre) => {
    setOcupado(true);
    try {
      await quitarEmpresaDeLista(nombre);
      await refrescarOtrasEmpresas();
      toast(`«${nombre}» ya no está en la lista.`, 'success');
    } catch (e) {
      toast(`No se pudo quitar: ${e?.message || 'error desconocido'}`, 'error');
    }
    setQuitando(null);
    setOcupado(false);
  };

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-300 pb-20">
      <CabeceraAdmin
        icono={<Building2 size={20} />}
        titulo="Empresas"
        subtitulo={grupos ? `${grupos.empresas.length} en uso · ${grupos.nuevas.length} por revisar` : 'Modo admin'}
        onRecargar={() => { recargar(); refrescarOtrasEmpresas(); }}
        cargando={cargando}
      />

      <EstadoLista usuarios={usuarios} cargando={cargando} error={error} onRecargar={recargar} />

      {grupos && (
        <>
          <section className="flex flex-col gap-2">
            <h3 className={TITULO}>Por revisar</h3>
            <div className="rounded-[2rem] p-3 flex flex-col gap-2" style={PANEL}>
              {grupos.nuevas.length === 0 && (
                <p className="text-[11px] text-slate-500 text-center py-3">No hay empresas nuevas: todas las que ha escrito la gente ya están en la lista.</p>
              )}
              {grupos.nuevas.map((g) => <EmpresaNueva key={g.clave} grupo={g} onAnadir={anadir} ocupado={ocupado} />)}
              {grupos.sinNombre.length > 0 && (
                <p className="text-[10px] text-slate-500 leading-snug px-1">
                  {grupos.sinNombre.length === 1 ? '1 usuario eligió' : `${grupos.sinNombre.length} usuarios eligieron`} «Otra empresa» sin escribir cuál.
                </p>
              )}
            </div>
          </section>

          {anadidas.length > 0 && (
            <section className="flex flex-col gap-2">
              <h3 className={TITULO}>Añadidas por ti</h3>
              <div className="rounded-[2rem] p-3 flex flex-col gap-1" style={PANEL}>
                {anadidas.map((nombre) => (
                  <div key={nombre} className="flex items-center justify-between gap-2 px-2 py-1.5">
                    <span className="text-xs font-bold text-slate-800 truncate">{nombre}</span>
                    {quitando === nombre ? (
                      <span className="flex gap-1.5 shrink-0">
                        <button disabled={ocupado} onClick={() => quitar(nombre)} className="px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest text-white bg-red-500 disabled:opacity-40">Quitar</button>
                        <button onClick={() => setQuitando(null)} className="px-2.5 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest text-slate-500 bg-slate-100">No</button>
                      </span>
                    ) : (
                      <button onClick={() => setQuitando(nombre)} aria-label={`Quitar ${nombre} de la lista`} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 shrink-0"><X size={14} /></button>
                    )}
                  </div>
                ))}
                <p className="text-[10px] text-slate-400 leading-snug px-2 pt-1">Quitar una de la lista no cambia la empresa de quien ya la tiene.</p>
              </div>
            </section>
          )}

          <section className="flex flex-col gap-2">
            <h3 className={TITULO}>Todas las empresas</h3>
            <div className="rounded-[2rem] p-2 flex flex-col" style={PANEL}>
              {grupos.empresas.map((e) => (
                <EmpresaConUsuarios key={e.nombre} empresa={e} anadida={anadidas.includes(e.nombre)} onAbrir={abrir} />
              ))}
              {grupos.sinEmpresa.length > 0 && (
                <EmpresaConUsuarios empresa={{ nombre: 'Sin empresa guardada', tipo: 'otra', usuarios: grupos.sinEmpresa }} onAbrir={abrir} />
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
