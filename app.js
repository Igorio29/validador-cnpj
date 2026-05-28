const input = document.getElementById("cnpj-input");
const calculateBtn = document.getElementById("calculate-btn");
const copyBtn = document.getElementById("copy-btn");
const message = document.getElementById("message");
const resultValue = document.getElementById("result-value");
const resultStatus = document.getElementById("result-status");

function normalizeInput(value) {
  const raw = String(value ?? "").trim().toUpperCase();
  const allowed = /^[0-9A-Z.\-\/\s]*$/;

  if (!allowed.test(raw)) {
    return { ok: false, error: "Use apenas letras, numeros e separadores comuns." };
  }

  const cleaned = raw.replace(/[^0-9A-Z]/g, "");
  return { ok: true, cleaned };
}

function charValue(char) {
  if (/[0-9]/.test(char)) {
    return Number(char);
  }

  return char.charCodeAt(0) - 48;
}

function calculateDigit(base, weights) {
  return base
    .split("")
    .map(charValue)
    .reduce((sum, value, index) => sum + value * weights[index], 0);
}

function getDigit(remainder) {
  return remainder === 0 || remainder === 1 ? 0 : 11 - remainder;
}

function calculateDVs(base12) {
  const weightsFirst = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const sumFirst = calculateDigit(base12, weightsFirst);
  const firstRemainder = sumFirst % 11;
  const firstDigit = getDigit(firstRemainder);

  const weightsSecond = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const sumSecond = calculateDigit(`${base12}${firstDigit}`, weightsSecond);
  const secondRemainder = sumSecond % 11;
  const secondDigit = getDigit(secondRemainder);

  return {
    firstDigit,
    secondDigit,
    sumFirst,
    firstRemainder,
    sumSecond,
    secondRemainder,
  };
}

function setStatus(text, kind = "") {
  message.className = `message ${kind}`.trim();
  message.textContent = text;
}

function setResult(value, statusText) {
  resultValue.textContent = value;
  resultStatus.textContent = statusText;
  copyBtn.disabled = !value || value === "-";
}

function formatCnpj(raw14) {
  return `${raw14.slice(0, 12)}-${raw14.slice(12)}`;
}

function handleCalculate() {
  const normalized = normalizeInput(input.value);

  if (!normalized.ok) {
    setStatus(normalized.error, "error");
    setResult("-", "Entrada invalida");
    return;
  }

  const { cleaned } = normalized;

  if (cleaned.length !== 12 && cleaned.length !== 14) {
    setStatus(
      "Informe 12 caracteres para calcular ou 14 caracteres para validar.",
      "error",
    );
    setResult("-", "Quantidade invalida");
    return;
  }

  if (cleaned.length === 12) {
    const dv = calculateDVs(cleaned);
    const finalValue = `${cleaned}-${dv.firstDigit}${dv.secondDigit}`;

    setStatus(
      `DV calculado com sucesso: ${dv.firstDigit}${dv.secondDigit}.`,
      "success",
    );
    setResult(finalValue, "DV gerado");
    return;
  }

  const base = cleaned.slice(0, 12);
  const dvInformado = cleaned.slice(12);

  if (!/^\d{2}$/.test(dvInformado)) {
    setStatus("Nos 14 caracteres completos, os 2 ultimos devem ser numericos.", "error");
    setResult("-", "DV invalido");
    return;
  }

  const dv = calculateDVs(base);
  const esperado = `${dv.firstDigit}${dv.secondDigit}`;
  const finalValue = `${base}-${esperado}`;
  const valido = dvInformado === esperado;

  if (valido) {
    setStatus("CNPJ valido. Os digitos informados conferem.", "success");
    setResult(finalValue, "Validado");
    return;
  }

  setStatus(
    `CNPJ invalido. DV esperado: ${esperado}, informado: ${dvInformado}.`,
    "error",
  );
  setResult(finalValue, "Nao confere");
}

async function handleCopy() {
  const value = resultValue.textContent;

  if (!value || value === "-") {
    return;
  }

  try {
    await navigator.clipboard.writeText(value);
    setStatus("Resultado copiado para a area de transferencia.", "success");
  } catch {
    setStatus("Nao foi possivel copiar automaticamente neste navegador.", "error");
  }
}

calculateBtn.addEventListener("click", handleCalculate);
copyBtn.addEventListener("click", handleCopy);

input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    handleCalculate();
  }
});

input.addEventListener("input", () => {
  if (message.textContent) {
    message.textContent = "";
    message.className = "message";
  }
});

setResult("-", "Aguardando entrada");
