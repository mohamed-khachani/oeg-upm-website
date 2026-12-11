import { useEffect, useState } from 'react';
import { Plus, ShieldCheck, UserRound } from 'lucide-react';
import { api } from '../api';
import { Modal } from '../components/Modal';
import type { Value } from '../types';
/** Keep account administration separate from public people records and editorial permissions. */
export function TeamPage({ onNotice }: { onNotice: (text: string) => void }) {
  const [team, setTeam] = useState<Value>({ users: [], roles: [] }),
    [user, setUser] = useState<Value | null>(null),
    [role, setRole] = useState<Value | null>(null);
  /** Reload invited accounts and reusable editorial roles from the protected API. */
  async function refresh() {
    setTeam(await api('/api/users'));
  }
  useEffect(() => {
    refresh().catch((error) => onNotice(error.message));
  }, []);
  /** Validate and save an invited account through the administrator-only endpoint. */
  async function submitUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    try {
      await api('/api/users', {
        id: user.id,
        username: values.get('username'),
        name: values.get('name'),
        email: values.get('email'),
        password: values.get('password'),
        role: Number(values.get('role')),
        is_active: values.has('active'),
        is_superuser: values.has('administrator'),
      });
      setUser(null);
      await refresh();
      onNotice('Cuenta actualizada.');
    } catch (error) {
      onNotice((error as Error).message);
    }
  }
  /** Save explicit role capabilities while leaving default content access unrestricted. */
  async function submitRole(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    try {
      await api('/api/roles', {
        id: role.id,
        name: values.get('name'),
        permissions: ['edit', 'delete', 'upload', 'publish'].filter((key) =>
          values.has(key),
        ),
      });
      setRole(null);
      await refresh();
      onNotice('Rol actualizado.');
    } catch (error) {
      onNotice((error as Error).message);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">LAS PERSONAS QUE EDITAN</span>
          <h1>Equipo y roles</h1>
          <p>
            {team.users.length} de 100 cuentas. Todos los roles pueden gestionar
            contenido por defecto.
          </p>
        </div>
        <button
          className="button primary"
          onClick={() =>
            setUser({ is_active: true, membership__role_id: team.roles[0]?.id })
          }
        >
          <Plus size={16} />
          Añadir cuenta
        </button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Persona</th>
              <th>Rol editorial</th>
              <th>Acceso</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {team.users.map((account: Value) => (
              <tr key={account.id}>
                <td>
                  <div className="entity-cell">
                    <span className="avatar">
                      {(account.first_name ||
                        account.username)[0].toUpperCase()}
                    </span>
                    <div>
                      <strong>{account.first_name || account.username}</strong>
                      <small>{account.email || account.username}</small>
                    </div>
                  </div>
                </td>
                <td>
                  {team.roles.find(
                    (r: Value) => r.id === account.membership__role_id,
                  )?.name || 'Editor'}
                </td>
                <td>
                  <span
                    className={`badge ${account.is_active ? 'green' : 'red'}`}
                  >
                    {account.is_active ? 'Activo' : 'Desactivado'}
                    {account.is_superuser ? ' · Administrador' : ''}
                  </span>
                </td>
                <td>
                  <button
                    className="button small"
                    onClick={() => setUser(account)}
                  >
                    Editar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="page-heading" style={{ marginTop: 32 }}>
        <div>
          <h2>Roles de contenido</h2>
          <p>Restringe capacidades únicamente cuando sea necesario.</p>
        </div>
        <button
          className="button"
          onClick={() =>
            setRole({ permissions: ['edit', 'delete', 'upload', 'publish'] })
          }
        >
          <ShieldCheck size={16} />
          Crear rol
        </button>
      </div>
      <div className="roles-grid">
        {team.roles.map((item: Value) => (
          <section className="aside-card" key={item.id}>
            <h3>{item.name}</h3>
            <p>
              {item.permissions
                .map(
                  (p: string) =>
                    (
                      ({
                        edit: 'Editar',
                        delete: 'Eliminar',
                        upload: 'Subir imágenes',
                        publish: 'Publicar',
                      }) as Record<string, string>
                    )[p],
                )
                .join(' · ') || 'Solo lectura'}
            </p>
            <button className="button small" onClick={() => setRole(item)}>
              Editar permisos
            </button>
          </section>
        ))}
      </div>
      {user && (
        <Modal
          title={user.id ? 'Editar cuenta' : 'Añadir cuenta'}
          onClose={() => setUser(null)}
        >
          <form className="modal-body" onSubmit={submitUser}>
            <label className="field">
              Usuario
              <input
                name="username"
                defaultValue={user.username || ''}
                required
                readOnly={!!user.id}
              />
            </label>
            <div className="localized">
              <label className="field">
                Nombre
                <input name="name" defaultValue={user.first_name || ''} />
              </label>
              <label className="field">
                Correo electrónico
                <input
                  name="email"
                  type="email"
                  defaultValue={user.email || ''}
                />
              </label>
            </div>
            <label className="field">
              {user.id ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required={!user.id}
                minLength={8}
              />
            </label>
            <label className="field">
              Rol
              <select
                name="role"
                defaultValue={user.membership__role_id || team.roles[0]?.id}
              >
                {team.roles.map((r: Value) => (
                  <option value={r.id} key={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                name="active"
                defaultChecked={user.is_active}
              />
              Cuenta activa
            </label>
            <label className="check-label" style={{ marginTop: 14 }}>
              <input
                type="checkbox"
                name="administrator"
                defaultChecked={user.is_superuser}
              />
              Administrar cuentas y roles
            </label>
            <div className="modal-actions">
              <button className="button primary">Guardar cuenta</button>
            </div>
          </form>
        </Modal>
      )}
      {role && (
        <Modal
          title={role.id ? 'Editar rol' : 'Crear rol'}
          onClose={() => setRole(null)}
        >
          <form className="modal-body" onSubmit={submitRole}>
            <label className="field">
              Nombre del rol
              <input name="name" defaultValue={role.name || ''} required />
            </label>
            <div className="permissions">
              {Object.entries({
                edit: 'Crear y editar',
                delete: 'Eliminar contenido',
                upload: 'Subir imágenes',
                publish: 'Enviar a GitHub',
              }).map(([key, title]) => (
                <label key={key} className="check-label">
                  <input
                    type="checkbox"
                    name={key}
                    defaultChecked={role.permissions.includes(key)}
                  />
                  {title}
                </label>
              ))}
            </div>
            <div className="modal-actions">
              <button className="button primary">Guardar rol</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
