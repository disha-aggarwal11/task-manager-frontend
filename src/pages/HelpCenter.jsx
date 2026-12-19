import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ChevronDown, ChevronUp, Mail, BookOpen, Shield, CheckSquare } from 'lucide-react';
import Layout from '../components/Layout';
import { getStoredUser } from '../utils/storage';

const FAQS = [
  {
    category: 'Tasks & Board',
    question: 'How do I create, edit, or delete a task?',
    answer:
      'Use the "New Task" button in the top header or on the Overview, My Tasks, Calendar, or Projects pages. Click the pencil icon on any task to edit its title, description, due date, priority, or completion status, and the trash icon to remove it.',
  },
  {
    category: 'Tasks & Board',
    question: 'How does the Projects board organize my tasks?',
    answer:
      'The Projects board groups active tasks into High, Medium, and Low priority lanes plus a Completed lane. Use the quick dropdown on any card to move tasks between priorities or mark them done.',
  },
  {
    category: 'Calendar & Alerts',
    question: 'Where do notifications come from?',
    answer:
      'Notifications are automatically generated from your live tasks: overdue items, tasks due today, upcoming deadlines within the next 3 days, and completed tasks. You can mark individual items or all items as read.',
  },
  {
    category: 'Account & Security',
    question: 'How do I update my name, email, or password?',
    answer:
      'Open the Profile page from the sidebar or avatar icon. Click "Edit Profile" to change your username or email (your session token updates automatically), or use the "Change Password" form below it.',
  },
  {
    category: 'Account & Security',
    question: 'I forgot my password. How can I reset it?',
    answer:
      'On the login screen, click "Forgot password?" and enter your email address. You will receive a reset link that expires in 15 minutes.',
  },
  {
    category: 'Account & Security',
    question: 'Can I sign in with Google?',
    answer:
      'Yes! Click "Continue with Google" on either the Login or Sign Up page. Make sure your backend OAuth2 environment variables (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET) are configured.',
  },
];

const QUICK_GUIDES = [
  {
    title: 'Manage Tasks',
    description: 'Filter by status or priority and sort by due date.',
    icon: CheckSquare,
    to: '/tasks',
  },
  {
    title: 'Plan with Calendar',
    description: 'See every deadline on a monthly grid and schedule quickly.',
    icon: BookOpen,
    to: '/calendar',
  },
  {
    title: 'Account Security',
    description: 'Keep your profile and password up to date.',
    icon: Shield,
    to: '/profile',
  },
];

const HelpCenter = () => {
  const [user] = useState(getStoredUser);
  const [searchQuery, setSearchQuery] = useState('');
  const [openIndex, setOpenIndex] = useState(0);

  const filteredFaqs = useMemo(() => {
    if (!searchQuery.trim()) return FAQS;
    const query = searchQuery.toLowerCase();
    return FAQS.filter(
      (faq) =>
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query) ||
        faq.category.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  return (
    <Layout user={user} searchQuery={searchQuery} onSearchChange={setSearchQuery}>
      <div className="space-y-6 p-3 pb-20 sm:p-6 lg:pb-6">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-neutral-900 sm:text-2xl">
            <HelpCircle className="h-6 w-6 text-[#1d5335]" />
            Help Center
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Find quick answers, guides, and troubleshooting tips
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {QUICK_GUIDES.map(({ title, description, icon: Icon, to }) => (
            <Link
              key={title}
              to={to}
              className="rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)] transition-shadow hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1d5335]/10 text-[#1d5335]">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-sm font-semibold text-neutral-900">{title}</h2>
              <p className="mt-1 text-xs text-neutral-500">{description}</p>
            </Link>
          ))}
        </div>

        <section className="rounded-[20px] border border-neutral-200/80 bg-white p-5 shadow-[0_2px_6px_-2px_rgba(0,0,0,0.04)]">
          <h2 className="mb-4 text-base font-semibold text-neutral-900">Frequently Asked Questions</h2>
          <div className="divide-y divide-neutral-100">
            {filteredFaqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div key={faq.question} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                  >
                    <div>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-[#1d5335]">
                        {faq.category}
                      </span>
                      <p className="text-sm font-medium text-neutral-900">{faq.question}</p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-neutral-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-sm leading-relaxed text-neutral-600">{faq.answer}</p>
                  )}
                </div>
              );
            })}

            {filteredFaqs.length === 0 && (
              <p className="py-6 text-center text-sm text-neutral-500">
                No help articles matched &ldquo;{searchQuery}&rdquo;.
              </p>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-[20px] border border-[#1d5335]/20 bg-[#1d5335]/5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-5 w-5 text-[#1d5335]" />
            <div>
              <h2 className="text-sm font-semibold text-neutral-900">Still need help?</h2>
              <p className="text-xs text-neutral-600">
                Check the project README or open an issue on GitHub for support.
              </p>
            </div>
          </div>
          <a
            href="https://github.com/disha-aggarwal11/task-manager-frontend/issues"
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center justify-center rounded-[10px] bg-[#1d5335] px-4 text-xs font-medium text-white transition-colors hover:bg-[#17462d]"
          >
            Open Support Issue
          </a>
        </section>
      </div>
    </Layout>
  );
};

export default HelpCenter;
