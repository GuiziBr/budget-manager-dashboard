export const translations = {
	common: {
		appName: "Budget Manager",
		page: "Page",
		of: "of",
		previousPage: "Previous page",
		nextPage: "Next page",
		pageNumber: "Page {n}",
		pagination: "Pagination",
		cancel: "Cancel",
		save: "Save",
		delete: "Delete"
	},
	theme: {
		switchToLight: "Switch to light theme",
		switchToDark: "Switch to dark theme"
	},
	navigation: {
		mainLabel: "Main",
		tabBarLabel: "Primary",
		overview: "Overview",
		items: {
			month: "Month",
			recurring: "Recurring",
			settings: "Management"
		},
		settingsSections: {
			categories: "Categories",
			"payment-types": "Payment types",
			banks: "Banks",
			stores: "Stores"
		},
		tabs: {
			more: "More"
		}
	},
	settings: {
		sectionsLabel: "Management sections",
		back: "Back to Management",
		list: {
			edit: "Edit",
			delete: "Delete",
			retry: "Retry",
			loading: "Loading",
			loadError: "Couldn't load the {items}",
			empty: "No {items} yet",
			rowActions: "Actions for {name}",
			summary: "Showing {from}–{to} of {total} {items}",
			columns: {
				name: "Name",
				createdAt: "Created at",
				updatedAt: "Updated at"
			},
			// Column header and checkbox label of each lookup's flag
			flags: {
				category: "Uses envelopes",
				paymentType: "Has statement"
			},
			// Shown under the flag: what turning it on means
			flagHints: {
				category:
					"Months you open from now on get an envelope for this category. Existing envelopes don't change.",
				paymentType:
					"Expenses paid this way must have a bank. Existing expenses aren't checked again."
			},
			yes: "Yes",
			no: "No",
			items: {
				category: { plural: "categories", title: "Categories" },
				paymentType: { plural: "payment types", title: "Payment types" },
				bank: { plural: "banks", title: "Banks" },
				store: { plural: "stores", title: "Stores" }
			}
		},
		add: {
			added: "{name} added",
			placeholders: {
				category: "Category name",
				paymentType: "Payment type name",
				bank: "Bank name",
				store: "Store name"
			},
			nameLabel: "Name"
		},
		edit: {
			title: "Edit {item}",
			description: "Change {name}.",
			nameLabel: "Name",
			saved: "{name} saved",
			save: "Save",
			cancel: "Cancel"
		},
		remove: {
			title: "Delete {item}",
			confirm: "Are you sure you want to delete the {item} {name}?",
			deleted: "{name} deleted"
		},
		form: {
			validation: {
				name: "Enter a name"
			}
		}
	},
	comingSoon: {
		title: "Coming soon",
		description: "This screen is not available yet."
	},
	month: {
		previous: "Previous month: {month}",
		next: "Next month: {month}",
		switcherLabel: "{month}, choose a month",
		moreActions: "Month actions",
		deleteMonth: {
			menu: "Delete month",
			loading: "Checking what this month holds…",
			title: "Delete month",
			confirm: "Are you sure you want to delete {month}?",
			deleted: "{month} deleted",
			failed: "Couldn't delete the month. Try again."
		},
		noOpenedMonths: "No opened months yet",
		summary: {
			label: "Month summary",
			loading: "Loading summary",
			loadError: "Couldn't load the month summary",
			income: "Income",
			expenses: "Expenses",
			balance: "Balance",
			currency: "$",
			viewAll: "View all"
		},
		income: {
			title: "Income",
			description: "{month} income",
			loading: "Loading income",
			loadError: "Couldn't load the income",
			retry: "Retry",
			total: "Total income",
			ofSalary: "{amount} of this is salary",
			noSalary: "No salary this month",
			empty: "No income this month",
			salary: "Salary",
			received: "Received {date}",
			notReceived: "Not received yet",
			rowActions: "Actions for {item}",
			edit: "Edit",
			delete: "Delete",
			add: "Add income",
			deleteTitle: "Delete income",
			deleteConfirm: "Are you sure you want to delete the income {item}?",
			deleted: "{item} deleted",
			deleteFailed: "Couldn't delete the income. Try again.",
			form: {
				title: "Add income",
				description: "Add an income to {month}",
				editTitle: "Edit income",
				editDescription: "Edit an income of {month}",
				fields: {
					description: "Description",
					amount: "Amount",
					salary: "Salary",
					received: "Received"
				},
				salaryHint: "Counts towards your salary base",
				placeholders: {
					description: "Where did it come from?",
					amount: "0.00"
				},
				validation: {
					description: "Enter a description.",
					amount: "Enter an amount above 0, up to 2 decimals.",
					amountTooLarge: "The amount can't be more than 99,999,999.99."
				},
				save: "Save",
				finish: "Finish",
				cancel: "Cancel",
				saved: "{item} added to {month}.",
				savedEdit: "{item} updated."
			},
			close: "Close"
		},
		envelopes: {
			label: "Categories",
			title: "Categories",
			loading: "Loading envelopes",
			loadError: "Couldn't load the envelopes",
			hide: "Hide",
			show: "Show",
			overBudget: "{n} over budget",
			overBudgetShort: "{n} over",
			unavailable: "—",
			deleteTitle: "Delete envelope",
			deleteConfirm:
				"Are you sure you want to delete the {category} envelope? Its spend will leave this month's totals.",
			deleted: "{category} envelope deleted",
			deleteFailed: "Couldn't delete the envelope. Try again.",
			form: {
				title: "Add envelope",
				description: "Add an envelope to {month}",
				editTitle: "Edit budget",
				editDescription: "Edit the budget of an envelope of {month}",
				fields: { category: "Category", budget: "Budget" },
				placeholders: { category: "Select a category", budget: "0.00" },
				spentHint: "Spent so far: {amount}",
				validation: {
					category: "Choose a category.",
					amount: "Enter a budget above 0, up to 2 decimals.",
					amountTooLarge: "The budget can't be more than 99,999,999.99."
				},
				loading: "Loading the form",
				loadError: "Couldn't load the categories",
				retry: "Retry",
				save: "Save",
				cancel: "Cancel",
				saved: "{category} envelope added to {month}.",
				savedEdit: "{category} budget updated."
			}
		},
		table: {
			label: "Expenses",
			loading: "Loading expenses",
			loadError: "Couldn't load the expenses",
			retry: "Retry",
			showing: "Showing {from}–{to} of {total} expenses",
			emptyTitle: "No expenses yet",
			addExpense: "Add expense",
			addButton: "Add",
			addButtonHint: "Drag to move, or use the arrow keys",
			columns: {
				number: "#",
				item: "Item",
				category: "Category",
				payment: "Payment Type",
				due: "Due",
				paid: "Paid",
				amount: "Amount",
				actions: "Actions"
			},
			noDate: "—",
			installment: "{n}/{total}",
			recurring: "{n}",
			overdue: "Overdue",
			dueOn: "Due {date}",
			paidOn: "Paid {date}",
			overdueOn: "Overdue · {date}",
			paidState: "Paid: {item}",
			unpaidState: "Not paid: {item}",
			paidFailed: "Couldn't update the paid status. Try again.",
			rowActions: "Actions for {item}",
			edit: "Edit",
			delete: "Delete"
		},
		plan: {
			title: "Installment plan",
			description: "Details of this installment plan",
			amountPerPayment: "Amount per payment",
			payments: "Payments",
			loadFailed: "Couldn't load the plan.",
			retry: "Retry",
			changeAmount: "Change amount",
			newAmount: "New amount per payment",
			placeholder: "0.00",
			review: "Review",
			confirm:
				"Payments in {month} and later will change to {amount}. Earlier payments keep their amount.",
			save: "Save",
			back: "Back",
			close: "Close",
			noEffect:
				"Every payment of this plan is in a past month, so none can change.",
			saved: "{item} plan updated",
			saveFailed: "Couldn't change the plan's amount. Try again.",
			invalid: "Enter an amount above 0 with at most 2 decimals.",
			tooLarge: "The amount is too large."
		},
		delete: {
			title: "Delete expense",
			confirm: "Are you sure you want to delete the {type} {item}?",
			types: {
				"one-time": "one-time expense",
				installment: "installment",
				recurring: "recurring expense"
			},
			deleted: "{item} deleted",
			failed: "Couldn't delete the expense. Try again."
		},
		addMenu: {
			trigger: "Add",
			expense: { label: "Expense", hint: "A purchase or a bill" },
			income: { label: "Income", hint: "Salary or other money in" },
			envelope: {
				label: "Category",
				hint: "Set aside a budget for a category",
				disabled: "Every category already has a budget this month."
			}
		},
		form: {
			title: "Add expense",
			description: "Add an expense to {month}",
			editTitle: "Edit expense",
			editDescription: "Edit an expense of {month}",
			save: "Save",
			savedEdit: "{item} updated.",
			deleted: "(deleted)",
			editNotes: {
				installment:
					"Changes apply to this payment only. To change all remaining payments, edit the plan.",
				recurring:
					"Changes apply to this month only. The bill itself stays as it is.",
				recurringLink: "Edit the bill on the Recurring screen"
			},
			loading: "Loading the form",
			loadError: "Couldn't load the form options",
			retry: "Retry",
			none: "None",
			typeLabel: "Expense type",
			types: {
				oneTime: "One-time",
				installment: "Installments",
				recurring: "Recurring"
			},
			recurring: {
				note: "Added to this month and any later months that are already open, and copied into every month you open from now on. Manage it on the Recurring screen."
			},
			plan: {
				amountPerPayment: "Amount per payment",
				count: "Number of payments",
				interval: "Interval",
				firstPurchase: "First purchase date",
				monthly: "Monthly (30 days)",
				biweekly: "Bi-weekly (14 days)",
				custom: "Custom",
				customDays: "Days between payments",
				countPlaceholder: "At least 2",
				daysPlaceholder: "Days",
				summary:
					"{count} payments of {amount}, every {interval} days, from {start} to {end}. Total {total}.",
				added: "{count} payments added to {range}.",
				addedOne: "{count} payment added to {range}.",
				notInViewed: "None are in {month}.",
				rest: "The rest will appear as those months are opened.",
				savedUnplaced: "{item} added as an installment plan."
			},
			fields: {
				description: "Description",
				category: "Category",
				paymentType: "Payment type",
				bank: "Bank",
				store: "Store",
				amount: "Amount",
				purchased: "Purchased",
				due: "Due",
				paid: "Paid"
			},
			placeholders: {
				description: "What did you pay for?",
				category: "Select a category",
				paymentType: "Select type",
				bank: "Select bank",
				store: "Optional",
				amount: "0.00"
			},
			validation: {
				description: "Enter a description.",
				category: "Choose a category.",
				paymentType: "Choose a payment type.",
				amount: "Enter an amount above 0, up to 2 decimals.",
				amountTooLarge: "The amount can't be more than 99,999,999.99.",
				installmentCount: "Enter at least 2 payments.",
				interval: "Enter the days between payments.",
				firstPurchase: "Choose the first purchase date."
			},
			finish: "Finish",
			finishAddAnother: "Finish & add another",
			cancel: "Cancel",
			saved: "{item} added to {month}."
		},
		details: {
			close: "Close",
			previousExpense: "Previous expense",
			nextExpense: "Next expense",
			position: "Expense {n} of {total}",
			previousEnvelope: "Previous category",
			nextEnvelope: "Next category",
			envelopePosition: "Category {n} of {total}",
			expenseDescription: "Details of this expense",
			envelopeDescription: "{month} budget for this category",
			deleted: "(deleted)",
			expenseNotFound: "This expense no longer exists.",
			envelopeNotFound: "This envelope no longer exists.",
			status: {
				paid: "Paid",
				unpaid: "Not paid",
				overdue: "Overdue"
			},
			sectionsLabel: "Expense sections",
			sections: {
				payment: "Payment",
				dates: "Dates",
				plan: "Installment plan",
				recurring: "Recurring bill"
			},
			fields: {
				status: "Status",
				paymentType: "Payment type",
				bank: "Bank",
				store: "Store",
				purchased: "Purchased",
				due: "Due",
				paid: "Paid",
				payment: "Payment",
				interval: "Interval",
				firstPurchase: "First purchase",
				endDate: "Last payment",
				month: "Running",
				started: "Started",
				spent: "Spent",
				budget: "Budget",
				remaining: "Remaining",
				updated: "Spend updated"
			},
			none: "—",
			installmentProgress: "{n} of {total}",
			intervalDays: "Every {days} days",
			recurringMonth: "Month {n}",
			spendUnavailable: "Spend unavailable right now",
			overBy: "Over by {amount}",
			viewRecurring: "View on Recurring",
			viewPlan: "View plan",
			markPaid: "Mark as paid today",
			markUnpaid: "Mark as unpaid",
			edit: "Edit",
			editBudget: "Edit budget",
			delete: "Delete"
		},
		review: {
			title: "Review",
			description:
				"Check what was generated for {month}. Edit the recurring bill amounts and set the salary before you start the month.",
			intro:
				"Check what was generated for the month. You can change the recurring bill amounts and set the salary now.",
			done: "Done",
			close: "Close",
			ready: "{month} is ready",
			bills: {
				title: "Recurring bills",
				empty: "No recurring bills",
				loadError: "Couldn't load the recurring bills",
				amountLabel: "Amount for {name}",
				saveFailed: "Couldn't save {n} of the changes. Try again.",
				retry: "Retry"
			},
			installments: {
				title: "Installments",
				empty: "No installments due this month",
				loadError: "Couldn't load the installments",
				lastPayment: "Last payment"
			},
			envelopes: {
				title: "Categories",
				hint: "You can change a category's budget later from the month screen.",
				empty: "No categories",
				loadError: "Couldn't load the categories"
			},
			salary: {
				title: "Income",
				descriptionLabel: "Description of salary {n}",
				amountLabel: "Amount of salary {n}",
				removeLabel: "Remove salary {n}",
				addSalary: "Add salary",
				copiedHint: "Salary incomes were copied from last month",
				descriptionPlaceholder: "Salary description",
				loadError: "Couldn't load last month's salary",
				saveFailed:
					"Couldn't save {names}. Add it later from the income panel or try again.",
				retry: "Retry"
			},
			loading: "Loading"
		},
		states: {
			loading: "Loading month",
			errorTitle: "Couldn't load your months",
			retry: "Retry",
			notOpenedTitle: "{month} hasn't been opened yet",
			openMonth: "Open {month}",
			openConfirmTitle: "Open {month}?",
			openConfirmDescription:
				"This creates {month} with its installments, recurring bills and envelopes.",
			notTracked: "{month} wasn't tracked in the app",
			pastBadge: "Past month",
			pastNote:
				"You can edit this month. Envelopes of past months can't be changed."
		}
	},
	recurring: {
		title: "Recurring",
		addBill: "Add recurring bill",
		loading: "Loading recurring bills",
		loadError: "Couldn't load the recurring bills",
		retry: "Retry",
		empty: "No recurring bills yet. Add one from the Month screen",
		sections: {
			active: "Active",
			cancelled: "Cancelled"
		},
		billCount: { one: "{n} bill", other: "{n} bills" },
		monthsSince: "Month {n} · since {month}",
		cancelledBadge: "Cancelled {month}",
		endsBadge: "Ends {month}",
		startsOn: "Starts {month}",
		deleted: "(deleted)",
		none: "—",
		rowActions: "Actions for {name}",
		menu: {
			edit: "Edit",
			cancel: "Cancel bill",
			changeEnd: "Change end month",
			reactivate: "Reactivate",
			delete: "Delete"
		},
		form: {
			editTitle: "Edit {description}",
			editDescription:
				"Change the description, amount or starting count of {description}.",
			note: "Changes apply to months you open from now on. Months that are already open keep their rows.",
			description: "Description",
			amount: "Amount",
			monthsAlreadyPaid: "Months already paid",
			monthsAlreadyPaidHint:
				"Months you paid before adding this bill here. It sets where the count starts.",
			readOnly: {
				category: "Category",
				paymentType: "Payment type",
				bank: "Bank",
				store: "Store",
				starts: "Starts",
				hint: "To change them, cancel this bill, delete its rows in months that are already open, and add a new one."
			},
			save: "Save",
			cancel: "Cancel",
			saved: "{description} saved",
			validation: {
				monthsAlreadyPaid: "Enter a whole number, 0 or more."
			}
		},
		cancelDialog: {
			title: "Cancel {description}?",
			changeEndTitle: "Change end month of {description}?",
			description: "Choose the last month {description} appears in.",
			monthLabel: "Last month it appears in",
			explanation:
				"It won't be added to any month after {month}. Months that are already open keep their rows: delete them from the Month screen if you don't want them.",
			openMonthsOne: "{months} is already open, so it keeps its row.",
			openMonthsMany: "{months} are already open, so they keep their rows.",
			keep: "Keep bill",
			confirm: "Cancel bill",
			willEnd: "{description} will end after {month}",
			cancelled: "{description} cancelled"
		},
		reactivateDialog: {
			title: "Reactivate {description}?",
			description:
				"{description} will be added to the months you open from now on. Months already open aren't changed.",
			keep: "Keep as is",
			confirm: "Reactivate",
			reactivated: "{description} reactivated"
		},
		deleteDialog: {
			title: "Delete recurring bill",
			confirm:
				"Are you sure you want to delete the recurring bill {description}? Months that already have this bill keep their rows.",
			deleted: "{description} deleted"
		}
	},
	errors: {
		monthExists: "{month} is already open.",
		monthNotEmpty: "Remove this month's expenses, incomes and envelopes first.",
		envelopeExists: "{category} already has an envelope this month.",
		bankRequired: "Bank is required for this payment type.",
		noPeriodForInstallments:
			"Open the month of the first payment before adding this plan.",
		lookupGone: "{field} no longer exists. Choose another.",
		monthClosed: "Envelopes of past months can't be changed.",
		planGone: "This plan no longer exists.",
		envelopeGone: "This envelope no longer exists.",
		futureDate: "The purchase date can't be in the future.",
		generic: "Something went wrong. Try again.",
		recurring: {
			gone: "This recurring bill no longer exists.",
			saveFailed: "Couldn't save the recurring bill. Try again.",
			cancelFailed: "Couldn't cancel the bill. Try again.",
			reactivateBlocked:
				"This bill can't be reactivated. It, or its category, payment type, bank or store, was deleted.",
			reactivateFailed: "Couldn't reactivate the bill. Try again.",
			deleteFailed: "Couldn't delete the recurring bill. Try again."
		},
		lookup: {
			names: {
				category: { item: "category", withArticle: "A category" },
				paymentType: { item: "payment type", withArticle: "A payment type" },
				bank: { item: "bank", withArticle: "A bank" },
				store: { item: "store", withArticle: "A store" }
			},
			duplicateName: "{aItem} named '{name}' already exists.",
			itemGone: "This {item} no longer exists.",
			saveFailed: "Couldn't save the {item}. Try again.",
			deleteFailed: "Couldn't delete the {item}. Try again.",
			forbidden: "You don't have permission to change this.",
			inUse:
				"{name} is still in use by a recurring bill, or by an expense in the current or a future month. Change or remove those first.",
			inUseCategory:
				"{name} is still in use by a recurring bill, or by an expense or envelope in the current or a future month. Change or remove those first."
		},
		fields: {
			category: "Category",
			paymentType: "Payment type",
			bank: "Bank",
			store: "Store"
		}
	},
	auth: {
		login: {
			title: "Sign in",
			description: "Use the email and password for your budget.",
			emailPlaceholder: "you@example.com",
			showPassword: "Show password",
			hidePassword: "Hide password",
			email: "Email",
			password: "Password",
			submit: "Sign in",
			submitting: "Signing in...",
			forgotHint: "Contact the administrator to reset your password.",
			emailRequired: "Enter your email.",
			emailInvalid: "Enter a valid email.",
			passwordRequired: "Enter your password."
		},
		userMenu: {
			label: "Account",
			changePassword: "Change password",
			sessions: "Active sessions",
			signOut: "Sign out"
		},
		changePassword: {
			title: "Change password",
			description:
				"Other devices will be signed out when you change your password.",
			currentPassword: "Current password",
			newPassword: "New password",
			confirmPassword: "Confirm new password",
			submit: "Change password",
			submitting: "Changing...",
			currentRequired: "Enter your current password.",
			newTooShort: "Use at least 8 characters.",
			newTooLong: "Use at most 128 characters.",
			confirmMismatch: "The passwords don't match.",
			sameAsCurrent: "Choose a password different from the current one.",
			success: "Password changed."
		},
		sessions: {
			title: "Active sessions",
			description: "Devices signed in to your account.",
			current: "This device",
			unknownDevice: "Unknown device",
			signedInAt: "Signed in {date}",
			revoke: "Sign out",
			revokeOthers: "Sign out other devices",
			loading: "Loading sessions",
			empty: "No active sessions.",
			loadFailed: "Couldn't load your sessions. Try again.",
			revokeFailed: "Couldn't sign out that device. Try again.",
			revoked: "Device signed out.",
			revokedOthers: "Other devices signed out."
		},
		errors: {
			invalidCredentials: "Invalid email or password.",
			tooManyAttempts: "Too many attempts. Wait a minute and try again.",
			wrongCurrentPassword: "Your current password is incorrect.",
			weakPassword: "That password isn't accepted. Choose a stronger one.",
			sessionExpired: "Your session expired. Sign in again.",
			generic: "Something went wrong. Try again."
		},
		forbidden: "You don't have permission to change this."
	},
	errorBoundary: {
		title: "Something went wrong",
		description: "An unexpected error occurred. Please try again.",
		retry: "Try again"
	}
}
