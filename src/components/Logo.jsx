import { CheckCircle2 } from "lucide-react";

const Logo = ({
  size = "default",
  layout = "vertical",
  showSubtitle = true,
}) => {
  const styles = {
    sm: {
      container: "w-10 h-10 rounded-[10px]",
      icon: "w-5 h-5",
      title: "text-[17px] font-semibold tracking-tight",
      subtitle: "text-xs",
    },
    default: {
      container: "w-14 h-14 rounded-2xl",
      icon: "w-7 h-7",
      title: "text-2xl font-bold tracking-wide",
      subtitle: "text-sm",
    },
    lg: {
      container: "w-16 h-16 rounded-2xl",
      icon: "w-8 h-8",
      title: "text-3xl font-bold tracking-wide",
      subtitle: "text-base",
    },
  };

  const current = styles[size] || styles.default;

  const iconMark = (
    <div
      className={`${current.container} flex shrink-0 items-center justify-center overflow-visible bg-[#1d5335] shadow-sm shadow-[#1d5335]/15`}
    >
      <CheckCircle2
        className={`${current.icon} text-white`}
        strokeWidth={2.25}
      />
    </div>
  );

  if (layout === "horizontal") {
    return (
      <div className="flex items-center gap-3 overflow-visible">
        {iconMark}
        <span className={`${current.title} text-neutral-900`}>Task Manager</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      {iconMark}

      <h1 className={`mt-4 ${current.title} text-[#1d5335]`}>
        Task Manager
      </h1>

      {showSubtitle && (
        <p
          className={`mt-2 ${current.subtitle} text-center text-stone-500 max-w-xs leading-relaxed`}
        >
          Organize your work efficiently and stay productive every day.
        </p>
      )}
    </div>
  );
};

export default Logo;
