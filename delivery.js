const ruDelivery = (() => {
  const input=document.querySelector('input[autocomplete="tel"]');
  const cities="Уссурийск|Владивосток|Находка|Артём|Хабаровск|Благовещенск|Комсомольск-на-Амуре|Южно-Сахалинск|Якутск|Чита|Иркутск|Улан-Удэ|Красноярск|Новосибирск|Томск|Омск|Тюмень|Екатеринбург|Челябинск|Пермь|Уфа|Казань|Самара|Нижний Новгород|Москва|Санкт-Петербург|Воронеж|Волгоград|Ростов-на-Дону|Краснодар|Сочи|Калининград|Рязань|Пенза|Саратов|Тула|Ярославль|Мурманск|Барнаул|Кемерово|Тверь|Киров|Владимир|Вологда|Калуга|Архангельск|Ижевск|Оренбург|Орел|Белгород|Курск|Псков|Ставрополь|Сургут|Тольятти|Петропавловск-Камчатский|Магадан";
  for(const name of cities.split("|").sort((a,b)=>a.localeCompare(b,"ru"))){
    const option=document.createElement("option");option.value=name;document.querySelector("#cities").append(option);
  }
  function normalize(value){
    const raw=value.trim(),d=raw.replace(/\D/g,"");
    if(!/^\+?[\d\s().-]+$/.test(raw)||raw.startsWith("+")&&!/^7\d{10}$/.test(d)||!/^(?:7|8)?\d{10}$/.test(d))return "";
    return "+7"+d.slice(-10);
  }
  input.addEventListener("blur",()=>{
    const p=normalize(input.value);
    if(p)input.value=p.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/,"+7 ($1) $2-$3-$4");
  });
  return function read(form){
    const field=k=>form.elements.namedItem(k),val=k=>field(k).value.trim().replace(/\s+/g," ");
    const name=val("name"),phone=normalize(input.value),city=val("city"),pvz=val("address");
    const fail=(k,error)=>({field:field(k),error});
    if(!name)return fail("name","Укажите имя получателя");
    if(!phone)return fail(input.name,"Введите 10 цифр номера после +7");
    if(!/[а-яёa-z]/i.test(city))return fail("city","Выберите город или впишите свой населённый пункт");
    if(pvz.length<4||!/[а-яёa-z]/i.test(pvz))return fail("address","Укажите адрес ПВЗ Ozon с номером дома");
    const address="Ozon Доставка · ПВЗ, "+city+", "+pvz;
    return {data:{name,phone,address,comment:val("comment")}};
  };
})();
