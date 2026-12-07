<template>
  <main class="gate rise">
    <div>
      <div class="brand">Harry<br />Balenciaga</div>
      <p>
        Проклятая подиум-вечеринка. Один ТВ хостит комнату. Телефоны входят в
        хаос. Мода встречает пророчество.
      </p>
      <div class="actions">
        <RouterLink class="primary" to="/host">Открыть ТВ-хост</RouterLink>
        <RouterLink class="secondary" to="/join">Войти с телефона</RouterLink>
      </div>
    </div>
  </main>
</template>

<style>
.gate {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 2rem;
  text-align: center;
}
.gate .brand {
  font-size: clamp(2.8rem, 10vw, 6rem);
  line-height: 0.92;
  margin-bottom: 0.6rem;
}
.gate p {
  max-width: 34rem;
  margin: 0 auto 2rem;
  color: var(--muted);
  font-size: 1.1rem;
}
.actions {
  display: flex;
  gap: 0.8rem;
  justify-content: center;
  flex-wrap: wrap;
}
.actions a {
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  padding: 0.95rem 1.5rem;
  font-weight: 700;
}
.actions a.primary {
  background: var(--accent);
  color: #0b0d08;
}
.actions a.secondary {
  border: 1px solid var(--line);
  color: var(--ink);
  background: transparent;
}
</style>
