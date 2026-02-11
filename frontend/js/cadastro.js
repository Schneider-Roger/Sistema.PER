// =========================================================
// App React (JSX) - Cadastro de Endereço
// =========================================================

const { useEffect, useRef, useState } = React;

const API_BASE = "http://localhost:3001";

// ---------------------------------------------------------
// Constantes de domínio
// ---------------------------------------------------------
const TIPOS_LOGRADOURO = Object.freeze(['RUA', 'FAZENDA', 'RODOVIA', 'AVENIDA']);
const ESTADOS = Object.freeze([
  'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA',
  'MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN',
  'RS','RO','RR','SC','SP','SE','TO'
]);

const INITIAL_FORM = Object.freeze({
  nome: '',
  tipoLogradouro: '',
  logradouro: '',
  numero: '',
  complemento: '',
  bairro: '',
  cep: '',
  cidade: '',
  estado: ''
});

// ---------------------------------------------------------
// Utils
// ---------------------------------------------------------
function formatCEP(value) {
  const digits = String(value).replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function createId() {
  // Melhor que Date.now(); disponível na maioria dos browsers modernos
  return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now());
}

// ---------------------------------------------------------
// Componente principal
// ---------------------------------------------------------
function App() {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [cadastros, setCadastros] = useState([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  // -------------------------------------------------------
  // Handlers
  // -------------------------------------------------------
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCEPChange = (e) => {
    const formatted = formatCEP(e.target.value);
    setFormData((prev) => ({ ...prev, cep: formatted }));
  };

  const loadCadastros = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/enderecos?limit=50`);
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
    }
  };

  useEffect(() => {
    loadCadastros();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    try {
      const payload = {
        nome: formData.nome,
        tipo_logradouro: formData.tipoLogradouro,
        logradouro: formData.logradouro,
        numero: formData.numero,
        complemento: formData.complemento || null,
        bairro: formData.bairro,
        cep: formData.cep,
        cidade: formData.cidade,
        uf: formData.estado,
      };

      const res = await fetch(`${API_BASE}/api/enderecos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.message || 'Erro ao cadastrar.');
      }

      setFormData(INITIAL_FORM);
      await loadCadastros();

      setShowSuccess(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setShowSuccess(false), 3000);
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao cadastrar.');
    }
  };

  // -------------------------------------------------------
  // Render
  // -------------------------------------------------------
  return (
    <div className="container">
      <div className="header">
        <h1>Cadastro</h1>
        <p>Sistema de Registro de Endereços</p>
      </div>

      <div className="form-card">
        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="nome">Nome Completo</label>
              <input
                type="text"
                id="nome"
                name="nome"
                value={formData.nome}
                onChange={handleChange}
                placeholder="Digite seu nome"
                autoComplete="name"
                required
              />
            </div>

            <div className="form-row two-cols">
              <div className="form-group">
                <label htmlFor="tipoLogradouro">Tipo de Logradouro</label>
                <select
                  id="tipoLogradouro"
                  name="tipoLogradouro"
                  value={formData.tipoLogradouro}
                  onChange={handleChange}
                  required
                >
                  <option value="">Selecione</option>
                  {TIPOS_LOGRADOURO.map((tipo) => (
                    <option key={tipo} value={tipo}>{tipo}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="logradouro">Logradouro</label>
                <input
                  type="text"
                  id="logradouro"
                  name="logradouro"
                  value={formData.logradouro}
                  onChange={handleChange}
                  placeholder="Nome da rua"
                  autoComplete="address-line1"
                  required
                />
              </div>
            </div>

            <div className="form-row three-cols">
              <div className="form-group">
                <label htmlFor="numero">Número</label>
                <input
                  type="text"
                  id="numero"
                  name="numero"
                  value={formData.numero}
                  onChange={handleChange}
                  placeholder="Nº"
                  inputMode="numeric"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="complemento">Complemento</label>
                <input
                  type="text"
                  id="complemento"
                  name="complemento"
                  value={formData.complemento}
                  onChange={handleChange}
                  placeholder="Apto, Bloco..."
                  autoComplete="address-line2"
                />
              </div>

              <div className="form-group">
                <label htmlFor="cep">CEP</label>
                <input
                  type="text"
                  id="cep"
                  name="cep"
                  value={formData.cep}
                  onChange={handleCEPChange}
                  placeholder="00000-000"
                  inputMode="numeric"
                  maxLength="9"
                  autoComplete="postal-code"
                  required
                />
              </div>
            </div>

            <div className="form-row two-cols">
              <div className="form-group">
                <label htmlFor="bairro">Bairro</label>
                <input
                  type="text"
                  id="bairro"
                  name="bairro"
                  value={formData.bairro}
                  onChange={handleChange}
                  placeholder="Seu bairro"
                  autoComplete="address-level3"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="cidade">Cidade</label>
                <input
                  type="text"
                  id="cidade"
                  name="cidade"
                  value={formData.cidade}
                  onChange={handleChange}
                  placeholder="Sua cidade"
                  autoComplete="address-level2"
                  required
                />
              </div>
            </div>

            <div className="form-row two-cols">
              <div className="form-group">
                <label htmlFor="estado">Estado</label>
                <select
                  id="estado"
                  name="estado"
                  value={formData.estado}
                  onChange={handleChange}
                  autoComplete="address-level1"
                  required
                >
                  <option value="">Selecione</option>
                  {ESTADOS.map((uf) => (
                    <option key={uf} value={uf}>{uf}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <button className="btn-submit" type="submit">Cadastrar</button>
        </form>
      </div>

      {showSuccess && (
        <div className="success-message">Cadastro realizado com sucesso!</div>
      )}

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
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
