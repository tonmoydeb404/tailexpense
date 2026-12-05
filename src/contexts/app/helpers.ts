import countries from "~/data/countries.json";

const nameKey = "TAILEXPENSE_APP_NAME";
const currencyKey = "TAILEXPENSE_APP_CURRENCY";
const ageGroupKey = "TAILEXPENSE_APP_AGE_GROUP";

export const getData = () => {
  const name = localStorage.getItem(nameKey);
  let currency = localStorage.getItem(currencyKey);

  if (countries.findIndex((item) => item.currency === currency) === -1) {
    currency = null;
  }

  const ageGroup = localStorage.getItem(ageGroupKey);

  return { name: name || null, currency, ageGroup: ageGroup || null };
};

export const setData = (
  nameData: string,
  currencyData: string,
  ageGroupData?: string | null
) => {
  localStorage.setItem(nameKey, nameData);
  localStorage.setItem(currencyKey, currencyData);
  if (ageGroupData) localStorage.setItem(ageGroupKey, ageGroupData);
  else if (ageGroupData === null) localStorage.removeItem(ageGroupKey);

  return getData();
};
