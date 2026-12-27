// Both checkouts send one address string to the order API.
const ruDelivery = (() => {
  function normalize(value) {
    const raw = value.trim();
    if (!/^\+?[\d\s().-]+$/.test(raw)) return "";
    const digits = raw.replace(/\D/g, "");
    if (raw.startsWith("+") && !/^7\d{10}$/.test(digits)) return "";
    if (!/^(?:7|8)?\d{10}$/.test(digits)) return "";
    return "+7" + digits.slice(-10);
  }

  const input = document.querySelector('input[autocomplete="tel"]');
  input.addEventListener("blur", () => {
    const phone = normalize(input.value);
    if (phone) input.value = phone.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, "+7 ($1) $2-$3-$4");
  });

  return function read(form) {
    const fields = form.elements;
    const value = key => fields.namedItem(key).value.trim();
    const name = value("name"), phone = normalize(input.value);
    const city = value("city"), region = value("region"), zip = value("postal");
    const street = value("address");
    const fail = (key, error) => ({field: fields.namedItem(key), error});
    if (!name) return fail("name", "Укажите имя получателя");
    if (!phone) return fail(input.name, "Введите 10 цифр номера после +7");
    if (!city) return fail("city", "Укажите населённый пункт");
    if (!street) return fail("address", "Укажите улицу и дом или адрес пункта выдачи");
    if (zip && !/^\d{6}$/.test(zip)) return fail("postal", "Индекс должен содержать 6 цифр");
    const address = ["Россия", zip, region, city, street].filter(Boolean).join(", ");
    return {data: {name, phone, address, comment: value("comment")}};
  };
})();
