// =========================================================
// App React (JSX) - Não Entregues
// =========================================================

const { useEffect, useMemo, useState } = React;

const API_BASE = "http://localhost:3001";
const normalizeNome = (nome) => String(nome || '').replace(/^\s*\d+[\d\s.\-]*\s*/, '').trim();

function NaoEntreguesApp() {
  const [edicoes, setEdicoes] = useState([]);
  const [edicao, setEdicao] = useState('219');
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);

  const loadEdicoes = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/entregas/edicoes`);
      if (!res.ok) throw new Error('Falha ao carregar edições');
      const payload = await res.json();
      const list = Array.isArray(payload.data) ? payload.data : [];
      setEdicoes(list);
      if (!edicao && list.length) {
        const preferred = list.find((item) => String(item.edicao) === '219');
        setEdicao(preferred ? '219' : String(list[0].edicao));
      }
    } catch (err) {
      setEdicoes([]);
    }
  };

  const loadNaoEntregues = async (value) => {
    const edicaoValue = String(value || '').trim();
    if (!edicaoValue) {
      setRows([]);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/entregas/edicoes/${edicaoValue}/nao-entregues`);
      if (!res.ok) throw new Error('Falha ao carregar lista');
      const payload = await res.json();
      setRows(Array.isArray(payload.data) ? payload.data : []);
    } catch (err) {
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEdicoes();
  }, []);

  useEffect(() => {
    if (edicao) {
      loadNaoEntregues(edicao);
    }
  }, [edicao]);

  const filteredRows = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) => {
      return [row.codigo_assinante, row.nome, row.motivo, row.observacao, row.periodico]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [q, rows]);

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>Não Entregues</h1>
          <p>Lista de nomes e motivos</p>
        </div>
        <div className="actions">
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => { window.location.href = 'dashboard.html'; }}
          >
            Voltar
          </button>
        </div>
      </div>

      <div className="section">
        <div className="controls">
          <select
            className="input"
            value={edicao}
            onChange={(e) => setEdicao(e.target.value)}
          >
            <option value="">Selecione a edição</option>
            {edicoes.map((item) => (
              <option key={item.edicao} value={item.edicao}>{item.edicao}</option>
            ))}
          </select>
          <input
            className="input"
            type="text"
            placeholder="Buscar por nome, motivo, código..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="empty">Carregando...</div>
        ) : filteredRows.length === 0 ? (
          <div className="empty">Nenhum registro para esta edição.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Motivo</th>
                  <th>Observação</th>
                  <th>Data</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row, index) => (
                  <tr key={`${row.codigo_assinante || row.nome}-${index}`}>
                    <td>{normalizeNome(row.nome) || '-'}</td>
                    <td>{row.motivo || '-'}</td>
                    <td>{row.observacao || '-'}</td>
                    <td>{row.data || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<NaoEntreguesApp />);
