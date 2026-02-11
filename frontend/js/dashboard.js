// =========================================================
// App React (JSX) - Dashboard
// =========================================================

const { useEffect, useState } = React;

const API_BASE = "http://localhost:3001";

const formatNumber = (value) => new Intl.NumberFormat('pt-BR').format(value || 0);
const normalizeNome = (nome) => String(nome || '').replace(/^\s*\d+[\d\s.\-]*\s*/, '').trim();

function DashboardApp() {
  const [ufStats, setUfStats] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedUF, setSelectedUF] = useState('');
  const [cities, setCities] = useState([]);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [motivoModalOpen, setMotivoModalOpen] = useState(false);
  const [selectedMotivo, setSelectedMotivo] = useState('');
  const [motivoItems, setMotivoItems] = useState([]);
  const [motivoLoading, setMotivoLoading] = useState(false);
  const [edicao, setEdicao] = useState('219');
  const [edicaoSummary, setEdicaoSummary] = useState(null);
  const [edicoes, setEdicoes] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const totalCadastrosValue = edicaoSummary?.totalCadastros ?? 0;
  const naoEntreguesValue = edicaoSummary?.totalNaoEntregaEncontrados ?? 0;
  const entreguesValue = edicaoSummary?.totalEntregues ?? 0;
  const motivosList = Array.isArray(edicaoSummary?.motivos) ? edicaoSummary.motivos : [];
  const lastUpdateLabel = edicaoSummary?.updatedAt
    ? new Date(edicaoSummary.updatedAt).toLocaleDateString('pt-BR')
    : 'Sem dados';
  const entregaRate = totalCadastrosValue > 0
    ? `${Math.round((entreguesValue / totalCadastrosValue) * 100)}%`
    : '0%';

  const loadUfStats = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/enderecos/stats/uf`);
      if (!res.ok) throw new Error('Falha ao carregar UF');
      const payload = await res.json();
      setUfStats(Array.isArray(payload.data) ? payload.data : []);
    } catch (err) {
      setUfStats([]);
    }
  };

  const loadEdicaoSummary = async (value) => {
    const edicaoValue = String(value || '').trim();
    if (!edicaoValue) {
      setEdicaoSummary(null);
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/entregas/edicoes/${edicaoValue}`);
      if (!res.ok) throw new Error('Falha ao carregar edição');
      const payload = await res.json();
      setEdicaoSummary(payload?.data || null);
    } catch (err) {
      setEdicaoSummary(null);
    }
  };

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

  useEffect(() => {
    loadUfStats();
    loadEdicoes();
    if (edicao) {
      loadEdicaoSummary(edicao);
    }

    const onFocus = () => {
      loadUfStats();
      loadEdicoes();
      if (edicao) {
        loadEdicaoSummary(edicao);
      }
    };
    window.addEventListener('focus', onFocus);

    const intervalId = setInterval(() => {
      loadUfStats();
      loadEdicoes();
      if (edicao) {
        loadEdicaoSummary(edicao);
      }
    }, 10000);

    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(intervalId);
    };
  }, [edicao]);

  const openUfModal = async (uf) => {
    setSelectedUF(uf);
    setModalOpen(true);
    setCities([]);
    setCitiesLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/enderecos/stats/uf/${uf}/cidades`);
      if (!res.ok) throw new Error('Falha ao carregar cidades');
      const payload = await res.json();
      setCities(Array.isArray(payload.data) ? payload.data : []);
    } catch (err) {
      setCities([]);
    } finally {
      setCitiesLoading(false);
    }
  };

  const openMotivoModal = async (motivo) => {
    if (!edicao) return;
    setSelectedMotivo(motivo);
    setMotivoModalOpen(true);
    setMotivoItems([]);
    setMotivoLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/entregas/edicoes/${edicao}/nao-entregues`);
      if (!res.ok) throw new Error('Falha ao carregar motivos');
      const payload = await res.json();
      const list = Array.isArray(payload.data) ? payload.data : [];
      const filtered = list.filter((item) => String(item.motivo || '').trim() === String(motivo || '').trim());
      setMotivoItems(filtered);
    } catch (err) {
      setMotivoItems([]);
    } finally {
      setMotivoLoading(false);
    }
  };

  const handleExportPer = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/per/export`);
      if (!res.ok) throw new Error('Falha ao gerar .PER');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = res.headers.get('Content-Disposition')?.split('filename=')[1] || 'export_PER.per';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Erro ao gerar arquivo .PER.');
    }
  };

  const handleNaoEntregaUpload = async () => {
    if (!uploadFile) {
      setUploadError('Selecione um arquivo .xls ou .xlsx.');
      return;
    }

    setUploading(true);
    setUploadError('');
    setEdicaoSummary(null);

    try {
      const formData = new FormData();
      formData.append('file', uploadFile);

      const res = await fetch(`${API_BASE}/api/entregas/nao-entrega/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const message = (await res.json())?.message || 'Falha ao processar relatório.';
        throw new Error(message);
      }

      const payload = await res.json();
      setEdicaoSummary({
        matchField: payload.matchField,
        totalCadastros: payload.totalCadastros,
        totalNaoEntregaArquivo: payload.totalNaoEntregaArquivo,
        totalNaoEntregaEncontrados: payload.totalNaoEntregaEncontrados,
        totalNaoEntregaNaoEncontrados: payload.totalNaoEntregaNaoEncontrados,
        totalEntregues: payload.totalEntregues,
        updatedAt: new Date().toISOString(),
      });
      loadEdicoes();
    } catch (err) {
      setUploadError(err?.message || 'Falha ao processar relatório.');
    } finally {
      setUploading(false);
    }
  };


  return (
    <div className="container">
      <div className="header">
        <div>
          <h1>Dashboard</h1>
          <p>Revista • Entregas e cadastros</p>
        </div>
        <div className="actions">
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => { window.location.href = 'vercadastros.html'; }}
          >
            Ver Cadastros
          </button>
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => { window.location.href = 'naoentregues.html'; }}
          >
            Lista de Motivos
          </button>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => { window.location.href = 'cadastro.html'; }}
          >
            Novo Cadastro
          </button>
          <button
            className="btn btn-ghost"
            type="button"
            onClick={handleExportPer}
          >
            Gerar arquivo .PER
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <h3>Total de Assinantes</h3>
          <strong>{formatNumber(totalCadastrosValue)}</strong>
        </div>
        <div className="kpi-card">
          <h3>Entregues</h3>
          <strong>{formatNumber(entreguesValue)}</strong>
        </div>
        <div className="kpi-card">
          <h3>Não Entregues</h3>
          <strong>{formatNumber(naoEntreguesValue)}</strong>
        </div>
        <div className="kpi-card">
          <h3>Última Atualização</h3>
          <strong>{lastUpdateLabel}</strong>
        </div>
      </div>

      <div className="section">
        <h2>Status de Entregas</h2>
        <div className="list">
          <div className="list-item">
            <span>Entregas confirmadas</span>
            <span>{formatNumber(entreguesValue)}</span>
          </div>
          <div className="list-item">
            <span>Entregas pendentes</span>
            <span>{formatNumber(naoEntreguesValue)}</span>
          </div>
          <div className="list-item">
            <span>Taxa de entrega</span>
            <span>{entregaRate}</span>
          </div>
        </div>
      </div>

      <div className="section">
        <h2>Relatório de Não Entrega (.xls)</h2>
        <div className="upload-card">
          <div className="upload-row">
            <select
              className="upload-input"
              value={edicao}
              onChange={(e) => {
                const value = e.target.value;
                setEdicao(value);
                loadEdicaoSummary(value);
              }}
            >
              <option value="">Selecione a edição</option>
              {edicoes.map((item) => (
                <option key={item.edicao} value={item.edicao}>{item.edicao}</option>
              ))}
            </select>
            <input
              className="upload-input"
              type="file"
              accept=".xls,.xlsx"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            />
            <button
              className="btn btn-primary"
              type="button"
              onClick={handleNaoEntregaUpload}
              disabled={uploading}
            >
              {uploading ? 'Processando...' : 'Processar arquivo'}
            </button>
          </div>

          {uploadError && <div className="upload-error">{uploadError}</div>}

          {edicaoSummary && (
            <div className="upload-hint">
              Cruzamento por {edicaoSummary.matchField === 'codigo_assinante' ? 'Código Assinante' : 'Nome'}
            </div>
          )}

          {motivosList.length > 0 && (
            <div className="motivos-grid">
              {motivosList.map((item) => (
                <button
                  className="motivos-card"
                  type="button"
                  key={item.motivo}
                  onClick={() => openMotivoModal(item.motivo)}
                >
                  <span className="motivos-label">{item.motivo}</span>
                  <strong className="motivos-value">{formatNumber(item.total)}</strong>
                </button>
              ))}
            </div>
          )}

        </div>
      </div>

      <div className="section">
        <h2>Cadastros por UF</h2>
        <div className="uf-grid">
          {ufStats.length === 0 ? (
            <div className="uf-empty">Nenhum cadastro por UF</div>
          ) : (
            ufStats.map((row) => (
              <button
                className="uf-card"
                key={row.uf}
                type="button"
                onClick={() => openUfModal(row.uf)}
              >
                <span className="uf-label">{row.uf}</span>
                <strong className="uf-value">{formatNumber(row.total)}</strong>
              </button>
            ))
          )}
        </div>
      </div>

      <div className="section">
        <h2>Atividades recentes</h2>
        <div className="list">
          <div className="list-item">
            <span>Entrega confirmada • Ana Paula</span>
            <span>Hoje • 09:32</span>
          </div>
          <div className="list-item">
            <span>Entrega pendente • Carlos Silva</span>
            <span>Hoje • 08:50</span>
          </div>
          <div className="list-item">
            <span>Atualização de endereço</span>
            <span>Ontem • 17:10</span>
          </div>
        </div>
      </div>

      <div className="section">
        <h2>Próximas ações</h2>
        <div className="list">
          <div className="list-item">
            <span>Revisar cadastros pendentes</span>
            <span>5 itens</span>
          </div>
          <div className="list-item">
            <span>Exportar relatório semanal</span>
            <span>Em 2 dias</span>
          </div>
        </div>
      </div>

      <div className="bottom-actions">
        <button
          className="btn btn-danger"
          type="button"
          onClick={() => { window.location.href = 'login.html'; }}
        >
          Logoff
        </button>
      </div>

      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Cidades • {selectedUF}</h3>
              <button className="modal-close" type="button" onClick={() => setModalOpen(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              {citiesLoading ? (
                <div className="modal-empty">Carregando...</div>
              ) : cities.length === 0 ? (
                <div className="modal-empty">Nenhuma cidade encontrada.</div>
              ) : (
                <div className="modal-list">
                  {cities.map((c) => (
                    <div className="modal-item" key={c.cidade}>
                      <span>{c.cidade}</span>
                      <span>{formatNumber(c.total)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {motivoModalOpen && (
        <div className="modal-overlay" onClick={() => setMotivoModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>{selectedMotivo}</h3>
                <p className="modal-subtitle">Edição {edicao || '-'}</p>
              </div>
              <button className="modal-close" type="button" onClick={() => setMotivoModalOpen(false)}>
                ×
              </button>
            </div>
            <div className="modal-body">
              {motivoLoading ? (
                <div className="modal-empty">Carregando...</div>
              ) : motivoItems.length === 0 ? (
                <div className="modal-empty">Nenhum nome encontrado.</div>
              ) : (
                <div className="modal-list">
                  {motivoItems.map((item, idx) => (
                    <div className="modal-item" key={`${item.codigo_assinante || item.nome}-${idx}`}>
                      <span>{normalizeNome(item.nome) || '-'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------
// Bootstrap React
// ---------------------------------------------------------
ReactDOM.createRoot(document.getElementById('root')).render(<DashboardApp />);
