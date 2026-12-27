import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Search } from 'lucide-react';
import { useAdminUsuarios } from '../../hooks/useAdminUsuarios';
import { resumenUsuarios, coincideBusqueda } from '../../utils/adminUsuarios';
import { PANEL } from './estilos';
import { CabeceraAdmin, Contador, EstadoLista, FilaUsuario } from './AdminUI';
import { InteresPlanes } from './InteresPlanes';

// Con cientos de usuarios, pintarlos todos a la vez se nota en un móvil viejo: se
// enseñan los primeros y el buscador hace el resto.
const MAX_FILAS = 60;

/**
 * AdminUsuariosView — modo admin, pestaña Usuarios: cuántos hay registrados, cuántos
 * usan la app y la lista para buscar a cualquiera y abrir su ficha.
 */
export function AdminUsuariosView() {
  const navigate = useNavigate();
  const { usuarios, cargando, error, recargar } = useAdminUsuarios();
  const [busqueda, setBusqueda] = useState('');
  const [recargas, setRecargas] = useState(0);

  const resumen = useMemo(() => (usuarios ? resumenUsuarios(usuarios) : null), [usuarios]);
  // Los que más recientemente han abierto la app, primero.
  const encontrados = useMemo(() => {
    if (!usuarios) return [];
    return usuarios
      .filter((u) => coincideBusqueda(u, busqueda))
      .sort((a, b) => (b.lastActiveAt || 0) - (a.lastActiveAt || 0));
  }, [usuarios, busqueda]);

  const recargarTodo = () => { setRecargas((n) => n + 1); recargar(); };
  const abrir = (uid) => navigate(`/admin/usuario/${uid}`);

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-300 pb-20">
      <CabeceraAdmin
        icono={<Users size={20} />}
        titulo="Usuarios"
        subtitulo={resumen ? `${resumen.registrados} con cuenta` : 'Modo admin'}
        onRecargar={recargarTodo}
        cargando={cargando}
      />

      <EstadoLista usuarios={usuarios} cargando={cargando} error={error} onRecargar={recargar} />

      {resumen && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Contador
              testId="admin-registrados"
              etiqueta="Registrados"
              valor={resumen.registrados}
              detalle={`${resumen.deAnged} de ANGED · ${resumen.deOtras} de otras`}
            />
            <Contador
              testId="admin-activos"
              etiqueta="Usan la app (7 días)"
              valor={resumen.activos7}
              detalle={`${resumen.activos30} en 30 días`}
            />
            <Contador
              etiqueta="Por plataforma"
              valor={`${resumen.ios} / ${resumen.android}`}
              detalle={`iPhone / Android${resumen.web ? ` · ${resumen.web} web` : ''}`}
            />
          </div>
          <InteresPlanes recargas={recargas} />
          <p className="text-[10px] text-slate-500 leading-snug px-2">
            Quien usa la app sin cuenta no sale aquí: sus datos se quedan en su móvil.
            {resumen.sinDatosDeUso === 1 && ' 1 no ha abierto la app desde agosto de 2026 (o usa una versión anterior) y no cuenta como activo.'}
            {resumen.sinDatosDeUso > 1 && ` ${resumen.sinDatosDeUso} no han abierto la app desde agosto de 2026 (o usan una versión anterior) y no cuentan como activos.`}
          </p>

          <div className="rounded-[2rem] p-3 flex flex-col gap-1" style={PANEL}>
            <label className="flex items-center gap-2 bg-slate-100 rounded-2xl px-3 py-2.5 mb-1">
              <Search size={14} className="text-slate-400" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre, email, empresa o tienda"
                aria-label="Buscar usuario"
                className="flex-1 bg-transparent outline-none text-xs text-slate-700 placeholder:text-slate-400"
              />
            </label>
            {encontrados.slice(0, MAX_FILAS).map((u) => <FilaUsuario key={u.uid} usuario={u} onAbrir={abrir} />)}
            {encontrados.length === 0 && <p className="text-[11px] text-slate-500 text-center py-4">Nadie coincide con «{busqueda}».</p>}
            {encontrados.length > MAX_FILAS && (
              <p className="text-[10px] text-slate-400 text-center py-2">
                Mostrando {MAX_FILAS} de {encontrados.length}. Escribe para buscar.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
