// =========================================================
// App React (JSX) - Tela de Login
// =========================================================

const { useState } = React;

function LoginApp() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [feedback, setFeedback] = useState('');

  // -------------------------------------------------------
  // Handlers
  // -------------------------------------------------------
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Simulação simples de validação local
    if (!formData.email || !formData.password) {
      setFeedback('Preencha e-mail e senha.');
      return;
    }

    setFeedback('Login enviado.');
    window.location.href = 'dashboard.html';
  };

  return (
    <div className="login-card">
      <div className="login-header">
        <h1>Login</h1>
        <p>Acesso ao sistema</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="email">E-mail</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="seuemail@dominio.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Senha</label>
          <input
            type="password"
            id="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </div>

        <div className="actions">
          <span>Esqueceu a senha?</span>
          <a href="#">Recuperar</a>
        </div>

        <button className="btn-submit" type="submit">Entrar</button>

        {feedback && <div className="feedback">{feedback}</div>}
      </form>
    </div>
  );
}

// ---------------------------------------------------------
// Bootstrap React
// ---------------------------------------------------------
ReactDOM.createRoot(document.getElementById('root')).render(<LoginApp />);
