export const HOME_HTML = String.raw`  <a class="skip" href="#deck">Pular para o deck de exemplo</a>

  <nav class="nav wrap" aria-label="Principal">
      <div class="nav-bar">
        <a class="logo" href="#topo"><svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#i-mark"/></svg>devdeck</a>
        <ul class="nav-links">
          <li><a href="#deck">Deck</a></li>
          <li><a href="#codex">Codex</a></li>
          <li><a href="#batalha">Batalha</a></li>
          <li><a href="#readme">README</a></li>
        </ul>
        <a class="nav-quiet" href="/sobre">Como calculamos</a>
        <a class="btn btn-light btn-nav" href="#gerar">Gerar carta</a>
        <details class="nav-menu">
          <summary>Menu</summary>
          <ul>
            <li><a href="#deck">Deck</a></li>
            <li><a href="#codex">Codex</a></li>
            <li><a href="#batalha">Batalha</a></li>
            <li><a href="#readme">README</a></li>
            <li><a href="/sobre">Como calculamos</a></li>
          </ul>
        </details>
      </div>
    </nav>

  <header class="hero" id="topo">

    <div class="hero-body wrap">
      <div class="hero-text" id="gerar">
        <h1>Seu GitHub vira uma carta colecionável</h1>
        <p class="hero-sub">Stats, raridade e tipo saem do seu perfil público. Depois é desafiar outro dev ou colar a carta no README.</p>
        <form class="gen" id="gen" autocomplete="off" action="/u" method="get" novalidate>
          <label class="sr-only" for="login">Usuário do GitHub</label>
          <div class="gen-field">
            <svg class="i" aria-hidden="true"><use href="#i-at"/></svg><span class="gen-prefix" aria-hidden="true">github.com/</span>
            <input id="login" name="login" type="text" spellcheck="false" placeholder="seu-usuario" autocapitalize="none" required aria-describedby="gen-help">
          </div>
          <button class="btn btn-light" type="submit">Gerar minha carta</button>
        </form>
        <p class="gen-help" id="gen-help" aria-live="polite">Só dados públicos do GitHub. Experimente o seu usuário</p>
      </div>
      <figure class="art" id="art">
        <canvas id="glyphs" aria-hidden="true"></canvas>
        <div class="art-card" id="art-card"></div>
        <svg class="pins-lines" id="pin-lines" aria-hidden="true"></svg>
        <div class="pins" id="pins" aria-hidden="true"></div>
        <figcaption class="sr-only">A carta lendária de @bruno-oss desenhada com caracteres de código: 91 de OVR, 3.200 estrelas, estágio gigabyte</figcaption>
      </figure>
    </div>

    <div class="wrap app-wrap">
      <div class="app" aria-label="Prévia do app devdeck com a carta de @carla-meetup" role="img">
        <div class="app-top"><i></i><i></i><i></i></div>
        <div class="app-body">
          <aside class="app-side">
            <div class="app-brand"><p class="logo"><svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#i-mark"/></svg>devdeck</p><svg class="i" aria-hidden="true"><use href="#i-panel"/></svg></div>
            <p class="app-search"><svg class="i" aria-hidden="true"><use href="#i-search"/></svg><span>Buscar dev</span><span class="keys"><kbd>⌘</kbd><kbd>K</kbd></span></p>
            <p class="app-label">Navegação</p>
            <ul class="app-nav">
              <li class="on"><svg class="i" aria-hidden="true"><use href="#i-card"/></svg><span>Carta</span></li>
              <li><svg class="i" aria-hidden="true"><use href="#i-book"/></svg><span>Codex</span><span class="cnt">6</span></li>
              <li><svg class="i" aria-hidden="true"><use href="#i-swords"/></svg><span>Batalhas</span><span class="cnt">12</span></li>
              <li><svg class="i" aria-hidden="true"><use href="#i-trend"/></svg><span>Evolução</span></li>
              <li><svg class="i" aria-hidden="true"><use href="#i-file"/></svg><span>README</span></li>
            </ul>
            <p class="app-label">Deck</p>
            <ul class="app-nav app-deck">
              <li data-type="dados"><i class="dot"></i><span>carla-meetup</span><span class="cnt">65</span></li>
              <li data-type="metal"><i class="dot"></i><span>bruno-oss</span><span class="cnt">91</span></li>
              <li data-type="lambda"><i class="dot"></i><span>davi-lambda</span><span class="cnt">51</span></li>
            </ul>
          </aside>
          <div class="app-main">
            <div class="app-bar"><p class="crumb"><svg class="i" aria-hidden="true"><use href="#i-card"/></svg>Carta</p><div class="app-user"><span class="icon-btn"><svg class="i" aria-hidden="true"><use href="#i-bell"/></svg></span><span class="chip"><span class="av">CN</span><span class="chip-name">Carla N.</span><svg class="i" aria-hidden="true"><use href="#i-chevron"/></svg></span></div></div>
            <div class="app-head"><p class="app-title">@carla-meetup <span>kilobyte</span></p>
              <div class="app-tools"><p class="app-seg"><span class="on">Frente</span><span>Verso</span></p><p class="app-date"><svg class="i" aria-hidden="true"><use href="#i-calendar"/></svg>2026<svg class="i" aria-hidden="true"><use href="#i-chevron"/></svg></p></div></div>
            <div class="stats">
              <div class="stat stat-card"><p class="stat-l">OVR</p><p class="stat-v">65</p><p class="stat-c">rara, tipo dados</p><div class="stat-obj" id="stat-obj"></div></div>
              <div class="stat"><p class="stat-l">Dias ativos em 2026</p><p class="stat-v">150</p><p class="stat-c"><span class="down">−21</span> vs 2025</p></div>
              <div class="stat"><p class="stat-l">Commits em 365 dias</p><p class="stat-v">520</p><p class="stat-c"><span class="hi">81</span> de velocidade</p></div>
              <div class="stat"><p class="stat-l">Experiência</p><p class="stat-v">9.200</p><p class="stat-c"><span class="hi">800</span> até megabyte</p></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>

  <main>
    <section class="deck wrap" id="deck" aria-labelledby="deck-title">
      <div class="deck-side">
        <h2 id="deck-title">O deck de exemplo</h2>
        <p class="lead">Cinco devs fictícios, calculados com as mesmas regras das cartas reais. Escolha um para ver a carta.</p>
        <p class="roster-head" aria-hidden="true"><span>Dev</span><span>Tipo</span><span>Raridade</span><span>OVR</span></p>
        <div class="roster" role="listbox" id="names" aria-labelledby="deck-title"></div>
        <p class="hint"><kbd>↑</kbd> <kbd>↓</kbd> trocam de dev</p>
        <p class="fact" id="show-fact" aria-live="polite"></p>
        <button class="btn btn-quiet" type="button" id="flip"><svg class="i" aria-hidden="true"><use href="#i-flip"/></svg><span>Virar a carta</span></button>
      </div>
      <div class="stage">
        <div class="show-card" id="show-card"></div>
        <p class="pin p-ovr" aria-hidden="true">média ponderada dos 6 stats</p>
        <p class="pin p-moves" aria-hidden="true">os 2 stats mais altos viram golpes</p>
        <p class="pin p-type" aria-hidden="true" id="pin-type">vence lambda, perde para script</p>
      </div>
    </section>

    <section class="origin" aria-labelledby="origin-title">
      <div class="wrap origin-grid">
        <div class="origin-text">
          <h2 id="origin-title">O verso da carta é o seu ano no GitHub</h2>
          <p>Cada furo no verso é um dia em que você contribuiu em algum repositório público nos últimos 365 dias. Quanto mais furos, mais alta a constância.</p>
          <p>O desenho vem dos cartões perfurados, que guardavam dados antes das telas: em 1890, foram eles que contaram a população dos Estados Unidos numa máquina Hollerith, como a da foto.</p>
        </div>
        <figure class="origin-photo">
          <div class="origin-back" id="origin-back" aria-hidden="true"></div>
          <p class="pin p-back" aria-hidden="true">1 furo = 1 dia com contribuição</p>
          <img src="/assets/close-up-of-the-hollerith-machine-in.jpg" width="1100" height="1452" alt="Mulher operando uma máquina Hollerith, perfurando cartões numa mesa de escritório, em foto antiga em preto e branco." decoding="async">
          <figcaption>Operadora de uma máquina Hollerith, National Museum of Health and Medicine</figcaption>
        </figure>
      </div>
    </section>

    <section class="codex wrap" id="codex" aria-labelledby="codex-title">
      <div class="codex-side">
        <h2 id="codex-title">Codex de linguagens</h2>
        <p class="lead">Cada linguagem que você usa vira uma espécie na sua coleção. O nível sobe com os repositórios, e as que você ainda não usou ficam em silhueta.</p>
        <dl class="levels">
          <div><dt>Ovo</dt><dd>1 repositório</dd></div>
          <div><dt>Filhote</dt><dd>2</dd></div>
          <div><dt>Jovem</dt><dd>4</dd></div>
          <div><dt>Adulto</dt><dd>8</dd></div>
          <div><dt>Ancião</dt><dd>16</dd></div>
          <div><dt>Mítico</dt><dd>32 ou mais</dd></div>
        </dl>
      </div>
      <div class="binder">
        <p class="binder-head"><svg class="i" aria-hidden="true"><use href="#i-book"/></svg><span id="codex-owner">Codex de @carla-meetup</span><span class="tnum" id="codex-count">6 de 80</span></p>
        <ul class="pockets" id="pockets"></ul>
      </div>
    </section>

    <section class="readme wrap" id="readme" aria-labelledby="readme-title">
      <div class="readme-head">
        <h2 id="readme-title">A carta no seu README</h2>
        <p class="lead">Escolha as opções e cole o código no README do seu perfil</p>
      </div>
      <div class="readme-grid">
        <div class="opts" id="bands">
          <div class="opt on" data-key="action">
            <div><p class="opt-title" id="o1">Atualizar a carta todo dia</p><p class="opt-desc">A GitHub Action baixa a carta às 06h17 UTC e só faz commit quando algo muda</p></div>
            <button class="switch" type="button" role="switch" aria-checked="true" aria-labelledby="o1"><span class="knob"></span></button>
          </div>
          <div class="opt" data-key="lang">
            <div><p class="opt-title" id="o2">Carta em inglês</p><p class="opt-desc">Os mesmos seis stats, com rótulos em inglês</p></div>
            <button class="switch" type="button" role="switch" aria-checked="false" aria-labelledby="o2"><span class="knob"></span></button>
          </div>
          <div class="opt on" data-key="theme">
            <div><p class="opt-title" id="o3">Tema claro</p><p class="opt-desc">Papel claro e tinta cobalto, para READMEs de fundo branco</p></div>
            <button class="switch" type="button" role="switch" aria-checked="true" aria-labelledby="o3"><span class="knob"></span></button>
          </div>
          <div class="opt" data-key="compact">
            <div><p class="opt-title" id="o4">Banner em vez de carta</p><p class="opt-desc">Uma linha com avatar, tipo, raridade, OVR e três espécies. Chega na fase 2.</p></div>
            <button class="switch" type="button" role="switch" aria-checked="false" aria-labelledby="o4"><span class="knob"></span></button>
          </div>
        </div>
        <div class="code">
          <div class="code-bar"><span class="file"><svg class="i" aria-hidden="true"><use href="#i-file"/></svg><span id="snippet-label">README.md e devdeck.yml</span></span><button class="btn btn-code" type="button" id="copy"><svg class="i" aria-hidden="true"><use href="#i-copy"/></svg><span>Copiar</span></button></div>
          <pre aria-labelledby="snippet-label"><code id="snippet"></code></pre>
        </div>
      </div>
    </section>

    <section class="battle wrap" id="batalha" aria-labelledby="battle-title">
      <div class="battle-head">
        <h2 id="battle-title">Batalha</h2>
        <p class="lead">Seis rodadas, uma por stat, sempre na mesma ordem. Quem tem vantagem de tipo multiplica os stats por 1,15.</p>
        <div class="rivals">
          <p><strong id="hero-name">carla-meetup</strong> enfrenta</p>
          <div class="seg" id="rival-list" role="radiogroup" aria-label="Escolha o oponente"></div>
        </div>
      </div>
      <div class="battle-grid">
        <div class="arena-wrap">
          <div class="arena" id="arena">
            <div class="fighter" id="fighter-a"></div>
            <div class="fighter" id="fighter-b"></div>
          </div>
          <div class="dialog"><p id="dialog" aria-live="polite"></p></div>
          <div class="arena-ctrl">
            <button class="btn" type="button" id="next"><svg class="i" aria-hidden="true"><use href="#i-play"/></svg><span>Começar a batalha</span></button>
            <button class="btn btn-quiet" type="button" id="skip"><svg class="i" aria-hidden="true"><use href="#i-skip"/></svg><span>Ver o resultado</span></button>
          </div>
        </div>
        <div class="scoreboard">
          <p class="score tnum" id="score"></p>
          <p class="verdict" id="verdict"></p>
          <table class="rounds">
            <thead><tr><th scope="col">Rodada</th><th scope="col" class="num" id="col-a">A</th><th scope="col" class="num" id="col-b">B</th></tr></thead>
            <tbody id="rounds"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="evo" id="evolucao" aria-labelledby="evo-title">
      <div class="wrap">
        <div class="evo-head">
          <h2 id="evo-title">A carta evolui com os anos</h2>
          <p class="lead">Cada ano de commits, pull requests e reviews soma experiência. Ao cruzar um limiar, a carta muda de estágio e ganha uma moldura nova.</p>
        </div>
        <figure class="xp">
          <div class="xp-fig" id="xp-fig"><svg id="xp" role="img" aria-label="Experiência acumulada de @bruno-oss de 2015 a 2026, em escala logarítmica: bit em 2015, kilobyte em 2017, megabyte em 2020 e gigabyte desde 2024, com 41.800 xp hoje"></svg></div>
          <figcaption>Experiência acumulada de @bruno-oss, em escala logarítmica, com o limiar de cada estágio</figcaption>
        </figure>
        <ol class="timeline">
          <li><div class="evo-card" data-stage="bit"></div><p class="evo-year tnum">2015</p><p class="evo-note">Bit, 320 xp</p></li>
          <li><div class="evo-card" data-stage="kilobyte"></div><p class="evo-year tnum">2017</p><p class="evo-note">Kilobyte, 3.100 xp</p></li>
          <li><div class="evo-card" data-stage="megabyte"></div><p class="evo-year tnum">2020</p><p class="evo-note">Megabyte, 12.400 xp</p></li>
          <li><div class="evo-card" data-stage="gigabyte"></div><p class="evo-year tnum">Hoje</p><p class="evo-note">Gigabyte, 41.800 xp</p></li>
        </ol>
      </div>
    </section>

    <section class="faq wrap" id="perguntas" aria-labelledby="faq-title">
      <h2 id="faq-title">Perguntas frequentes</h2>
      <div class="drawer" id="drawer">
        <details open>
          <summary>Quais dados vocês usam?</summary>
          <p>Só o que o GitHub mostra publicamente: estrelas, repositórios, linguagens, seguidores e o calendário de contribuições. Nada de e-mail, localização, empresa ou bio. Os dados ficam em cache por no máximo 7 dias.</p>
        </details>
        <details>
          <summary>Como a raridade é calculada?</summary>
          <p>60% vem das estrelas e 40% da atividade dos últimos 90 dias, numa escala logarítmica. Abaixo de 60 pontos a carta é comum, de 60 a 85 é rara e acima disso é lendária. Com mil estrelas, ela nunca cai abaixo de rara.</p>
        </details>
        <details>
          <summary>A batalha é sorteada?</summary>
          <p>Não. São seis rodadas, uma por stat, sempre na mesma ordem. Quem tem vantagem de tipo multiplica os stats por 1,15. Inverter os dois devs inverte o resultado.</p>
        </details>
        <details>
          <summary>Posso tirar minha carta da coleção?</summary>
          <p>Vai poder. A página de privacidade, em que você entra com o GitHub e tira a carta da coleção, chega na próxima versão. Até lá, nada fica guardado além do cache de no máximo 7 dias.</p>
        </details>
        <details>
          <summary>A carta mede se sou bom dev?</summary>
          <p>Não. Ela mede atividade pública no GitHub, que deixa de fora trabalho privado e tudo o que não vira commit. É um jogo, não uma avaliação.</p>
        </details>
        <details>
          <summary>De quanto em quanto tempo atualiza?</summary>
          <p>A carta é refeita a cada 6 horas no máximo. Com a GitHub Action, o seu README recebe a versão nova uma vez por dia.</p>
        </details>
      </div>
    </section>
  </main>

  <footer class="foot">
    <div class="wrap foot-grid">
      <div class="foot-brand">
        <a class="logo" href="#topo"><svg class="logo-mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#i-mark"/></svg>devdeck</a>
        <p>Projeto pessoal, sem afiliação com o GitHub. A carta mede atividade pública, não o valor de ninguém.</p>
      </div>
      <ul class="foot-links">
        <li><a href="#deck">Deck</a></li>
        <li><a href="#codex">Codex</a></li>
        <li><a href="#batalha">Batalha</a></li>
        <li><a href="#readme">README</a></li>
      </ul>
      <ul class="foot-links">
        <li><a href="#evolucao">Evolução</a></li>
        <li><a href="/sobre">Como calculamos</a></li>
        <li><a href="/sobre#d-priv">Privacidade</a></li>
      </ul>
      <p class="foot-meta">© 2026 devdeck. Os devs do deck, do codex e da batalha são fictícios<br>Foto: National Museum of Health and Medicine, via Wikimedia Commons, CC BY 2.0</p>
    </div>
  </footer>

`;
