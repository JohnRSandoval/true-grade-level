import OutclassLayout from "../outclass/layout";
import OutclassMarketingLayout from "../outclass/(marketing)/layout";

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <OutclassLayout>
      <OutclassMarketingLayout>{children}</OutclassMarketingLayout>
    </OutclassLayout>
  );
}
