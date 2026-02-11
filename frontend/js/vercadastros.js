// =========================================================
// App React (JSX) - Página de Cadastros
// =========================================================

const { useEffect, useMemo, useState } = React;

const API_BASE = "http://localhost:3001";

// ---------------------------------------------------------
function CadastrosApp() {
  const [query, setQuery] = useState('');
  const [estado, setEstado] = useState('');
  const [cidade, setCidade] = useState('');
  const [cadastros, setCadastros] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadCadastros = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (estado) params.set('uf', estado);
      if (cidade.trim()) params.set('cidade', cidade.trim());

      const res = await fetch(`${API_BASE}/api/enderecos?${params.toString()}`);
      if (!res.ok) throw new Error('Falha ao carregar cadastros');
      const payload = await res.json();
      const data = Array.isArray(payload.data) ? payload.data : [];
      const mapped = data.map((row) => ({
        id: row.id,
        nome: row.nome,
        tipoLogradouro: row.tipo_logradouro,
        logradouro: row.logradouro,
        numero: row.numero,
        complemento: row.complemento,
        bairro: row.bairro,
        cep: row.cep,
        cidade: row.cidade,
        estado: row.uf,
      }));
      setCadastros(mapped);
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao carregar cadastros.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCadastros();
  }, [query, estado, cidade]);

  const filtered = useMemo(() => cadastros, [cadastros]);

  const handleDelete = async (id) => {
    if (!window.confirm('Deseja excluir este cadastro?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/enderecos/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Falha ao excluir');
      await loadCadastros();
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao excluir.');
    }
  };

  const handleEdit = async (item) => {
    const nome = window.prompt('Nome', item.nome);
    if (nome === null) return;
    const logradouro = window.prompt('Logradouro', item.logradouro);
    if (logradouro === null) return;
    const numero = window.prompt('Número', item.numero);
    if (numero === null) return;
    const bairro = window.prompt('Bairro', item.bairro);
    if (bairro === null) return;
    const cidadeValue = window.prompt('Cidade', item.cidade);
    if (cidadeValue === null) return;
    const uf = window.prompt('UF', item.estado);
    if (uf === null) return;

    try {
      const payload = {
        nome,
        tipo_logradouro: item.tipoLogradouro,
        logradouro,
        numero,
        complemento: item.complemento || null,
        bairro,
        cep: item.cep,
        cidade: cidadeValue,
        uf,
      };
      const res = await fetch(`${API_BASE}/api/enderecos/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Falha ao editar');
      await loadCadastros();
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao editar.');
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Cadastros</h1>
        <p>Lista de endereços registrados</p>
      </div>

      <div className="filters">
        <input
          type="text"
          placeholder="Buscar por nome, bairro ou logradouro"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <input
          type="text"
          placeholder="Filtrar por cidade"
          value={cidade}
          onChange={(e) => setCidade(e.target.value)}
        />
        <select value={estado} onChange={(e) => setEstado(e.target.value)}>
          <option value="">UF</option>
          <option value="AC">AC</option>
          <option value="AL">AL</option>
          <option value="AP">AP</option>
          <option value="AM">AM</option>
          <option value="BA">BA</option>
          <option value="CE">CE</option>
          <option value="DF">DF</option>
          <option value="ES">ES</option>
          <option value="GO">GO</option>
          <option value="MA">MA</option>
          <option value="MT">MT</option>
          <option value="MS">MS</option>
          <option value="MG">MG</option>
          <option value="PA">PA</option>
          <option value="PB">PB</option>
          <option value="PR">PR</option>
          <option value="PE">PE</option>
          <option value="PI">PI</option>
          <option value="RJ">RJ</option>
          <option value="RN">RN</option>
          <option value="RS">RS</option>
          <option value="RO">RO</option>
          <option value="RR">RR</option>
          <option value="SC">SC</option>
          <option value="SP">SP</option>
          <option value="SE">SE</option>
          <option value="TO">TO</option>
        </select>
      </div>

      <div className="list">
        {loading ? (
          <div className="empty">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="empty">Nenhum cadastro encontrado.</div>
        ) : (
          filtered.map((item) => (
            <div className="card" key={item.id}>
              <h3>{item.nome}</h3>
              <p><strong>Endereço:</strong> {item.tipoLogradouro} {item.logradouro}, {item.numero}</p>
              <p><strong>Complemento:</strong> {item.complemento || '—'}</p>
              <p><strong>Bairro:</strong> {item.bairro}</p>
              <p><strong>CEP:</strong> {item.cep}</p>
              <p><strong>Cidade/UF:</strong> {item.cidade} - {item.estado}</p>
              <div className="card-actions">
                <button type="button" className="btn btn-edit" onClick={() => handleEdit(item)}>Editar</button>
                <button type="button" className="btn btn-delete" onClick={() => handleDelete(item.id)}>Excluir</button>
              </div>
            </div>
          ))
        )}
      </div>

      {errorMsg && (
        <div className="error-message">{errorMsg}</div>
      )}

      <div className="bottom-actions">
        <button
          className="btn-back"
          type="button"
          onClick={() => window.history.back()}
        >
          Voltar
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------
// Bootstrap React
// ---------------------------------------------------------
ReactDOM.createRoot(document.getElementById('root')).render(<CadastrosApp />);
