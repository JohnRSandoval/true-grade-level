const countFormat = new Intl.NumberFormat("en-US");
const velocityFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const percentFormat = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 });
const timeFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC", timeZoneName: "short",
});

export const formatAdminCount = (value: number) => countFormat.format(value);
export const formatAdminVelocity = (value: number) => velocityFormat.format(value);
export const formatAdminPercent = (value: number) => percentFormat.format(value);
export const formatAdminTime = (value: string) => timeFormat.format(new Date(value));
