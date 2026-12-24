import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import Icon from '../components/Icon.jsx';
import { CheckField, ChipField, SelectField, TextField } from '../components/Field.jsx';
import ToggleChip from '../components/ToggleChip.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { DEPARTMENTS, FRAMEWORKS, PROFILE_INDUSTRIES, TRACKS, TRACK_FRAMEWORK, frameworkOfTrack, guidanceForPaths } from '../data/taxonomy.js';
import { initials, pct } from '../lib/format.js';
import { getProfileValidationMode, registerProfile, updateProfile } from '../services/profileService.js';
import { getPublicMasterOptions } from '../services/publicService.js';
import usePageTitle from '../lib/usePageTitle.js';
import './biodata.css';

const ROLES = [
  { key: 'mentor', title: 'Mentor', sub: 'PSG Tech alumni', icon: 'user', tone: 'tone-navy-gold' },
  { key: 'mentee', title: 'Mentee', sub: 'Pre-final year student', icon: 'cap', tone: 'tone-blue' },
  { key: 'coordinator', title: 'Program team', sub: 'Head of Department, Program coordinator or department tutor', icon: 'presentation', tone: 'tone-gold' },
];

const DUTIES = {
  'Program coordinator':
    'Coordinates mentor-mentee matching, reviews department-specific industry problems and follows sessions, assessment progress and attendance in the selected department.',
  'Department tutor':
    'Joins pod sessions with students in the selected department, encourages participation, checks attendance and follows up after sessions.',
  'Head of Department (HOD)':
    'Oversees mentorship requests, student progress, assessments and attendance for the selected department.',
};

const FORMATS = ['Online', 'In person (on campus)', 'Either'];
const GENDER_OPTIONS = ['Female', 'Male', 'Non-binary', 'Other', 'Prefer not to say'];
const MENTOR_WORK_NOTICE = [
  'Alumni mentor who is working in an organization, kindly fill all the fields and upload your resume in Form 2.',
  'Alumni mentor who is an entrepreneur, kindly fill all the fields and upload your resume in Form 3.',
];
const PSG_BATCHES = Array.from({ length: 15 }, (_, index) => {
  const start = 1992 + index;
  return start === 2002 ? '2002-2004' : `${start}-${start + 4}`;
});
const mobileValid = (value) => String(value ?? '').trim() === '' || /^\d{10}$/.test(String(value ?? '').trim());
const emailValid = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? '').trim());
const establishmentYearValid = (value) => {
  if (!value) return true;
  if (!/^\d{4}$/.test(String(value))) return false;
  const year = Number(value);
  return year >= 1900 && year <= new Date().getFullYear();
};
const httpUrlValid = (value) => {
  if (!value) return true;
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};
const ACCOUNT_SECTION = {
  title: 'Account security',
  fields: [
    {
      name: 'password',
      label: 'Password',
      type: 'password',
      required: true,
      minLength: 8,
      maxLength: 72,
      autoComplete: 'new-password',
      hint: 'Use at least 8 characters.',
    },
    {
      name: 'confirmPassword',
      label: 'Confirm password',
      type: 'password',
      required: true,
      maxLength: 72,
      autoComplete: 'new-password',
    },
  ],
};

/**
 * The bio-data forms, as data. Field types: text (default), email, tel, url,
 * select, textarea, chips (one choice), multichips, check and info.
 * wide: true makes a field span the full row.
 */
const FORMS = {
  mentor: [
    {
      title: 'About you',
      fields: [
        { name: 'name', label: 'Full name', required: true },
        { name: 'gender', label: 'Gender', type: 'select', optional: true, options: GENDER_OPTIONS, placeholder: 'Select your gender' },
        { name: 'batch', label: 'PSG Tech batch', type: 'select', optional: true, options: PSG_BATCHES, placeholder: 'Select your batch' },
        { name: 'degree', label: 'Degree at PSG Tech', optional: true, placeholder: 'e.g. BE' },
        { name: 'studyDepartment', label: 'Department studied at PSG Tech', type: 'select', required: true, options: DEPARTMENTS, placeholder: 'Select your department' },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'mobile', label: 'Mobile number', type: 'tel', optional: true, pattern: '[0-9]*', inputMode: 'numeric', maxLength: 10, hint: 'Enter a 10-digit mobile number.' },
        { name: 'city', label: 'City and country', optional: true, placeholder: 'e.g. Chennai, India' },
        { name: 'linkedin', label: 'LinkedIn profile', type: 'url', optional: true, placeholder: 'Profile link' },
      ],
    },
    {
      title: 'Your work — alumni mentor working in an organization (Form 2)',
      fields: [
        { name: 'role', label: 'Current role', placeholder: 'e.g. Engineering Manager' },
        { name: 'org', label: 'Company / organization name', },
        { name: 'orgAddress', label: 'Organization address', },
        {
          name: 'industry',
          label: 'Industry',
          type: 'select',

          options: PROFILE_INDUSTRIES,
          placeholder: 'Select your industry',
          hint: 'Mentors are grouped by industry, not by college department.',
        },
        {
          name: 'experience',
          label: 'Years of experience',
          type: 'select',

          options: ['Under 10 years', '10–15 years', '15–20 years', '20–25 years', '25+ years'],
          placeholder: 'Select',
        },
        { name: 'expertise', label: 'Areas of expertise', placeholder: 'e.g. Cloud platforms, data governance' },
        { name: 'bio', label: 'Short bio', type: 'textarea', rows: 4, counter: 500, maxLength: 500, wide: true, placeholder: 'Your career so far, in a few lines' },
      ],
    },
    {
      title: 'Your work — alumni mentor who is an entrepreneur (Form 3)',
      fields: [
        { name: 'enterpriseName', label: 'Company / enterprise name' },
        { name: 'enterpriseAddress', label: 'Address' },
        { name: 'yearEstablished', label: 'Year of establishment', type: 'text', pattern: '[0-9]{4}', maxLength: 4, placeholder: 'e.g. 2020' },
        { name: 'domain1', label: 'Domain strength 1' },
        { name: 'domain2', label: 'Domain strength 2' },
        { name: 'domain3', label: 'Domain strength 3' },
        { name: 'entrepreneurBio', label: 'Short bio', type: 'textarea', rows: 4, counter: 500, maxLength: 500, wide: true, placeholder: 'Your enterprise and entrepreneurial experience, in a few lines' },
      ],
    },
    {
      title: 'Resume',
      fields: [
        { name: 'resume', label: 'Resume (PDF)', type: 'file', required: true, accept: '.pdf,application/pdf', hint: 'PDF only, up to 5 MB. One resume is required for review.' },
      ],
    },
    {
      title: 'How you will mentor',
      fields: [
        {
          name: 'tracks',
          label: 'Tracks you can guide',
          type: 'multichips',
          required: true,
          wide: true,
          options: TRACKS.map((t) => ({ value: t, label: `${t} · ${TRACK_FRAMEWORK[t]}` })),
        },
        {
          name: 'trackMatchingNotice',
          label: 'Mentor matching',
          type: 'info',
          wide: true,
          text: (values) => values.tracks.length
            ? 'Students can match your profile to the paths covered by your selected tracks.'
            : 'No mentoring track selected. Students cannot match your profile to a request until you select at least one track.',
        },
        {
          name: 'pods',
          label: 'Pods this cycle',
          type: 'chips',
          wide: true,
          options: [
            { value: '1', label: '1 pod · 5 students' },
            { value: '2', label: '2 pods · 10 students' },
          ],
        },
        { name: 'format', label: 'Preferred format', type: 'chips', wide: true, options: FORMATS },
        { name: 'slots', label: 'Preferred time slots', type: 'multichips', wide: true, options: ['Weekday evenings', 'Weekend mornings', 'Weekend afternoons'] },
        { name: 'timezone', label: 'Time zone', type: 'select', defaultValue: 'IST (India)', options: ['IST (India)', 'GST (Gulf)', 'SGT (Singapore)', 'UK time', 'US Eastern', 'US Pacific', 'Other'] },
        { name: 'problem', label: 'An industry problem you could bring', type: 'textarea', optional: true, wide: true, placeholder: 'A real problem from your workplace that a pod could solve in Session 3' },
        { name: 'consent', label: 'Show my profile to students and the program team', missing: 'consent to show your profile', type: 'check', optional: true, wide: true },
      ],
    },
  ],
  mentee: [
    {
      title: 'About you',
      fields: [
        { name: 'name', label: 'Full name', required: true },
        { name: 'gender', label: 'Gender', type: 'select', optional: true, options: GENDER_OPTIONS, placeholder: 'Select your gender' },
        { name: 'roll', label: 'Roll number', required: true },
        { name: 'dept', label: 'Department', type: 'select', required: true, options: DEPARTMENTS, placeholder: 'Select your department' },
        { name: 'year', label: 'Year', type: 'select', required: true, options: ['3rd year (pre-final)', 'Final year'], placeholder: 'Select' },
        { name: 'email', label: 'College email', type: 'email', required: true, hint: 'Use your @psgtech.ac.in college email address.' },
        { name: 'mobile', label: 'Mobile number', type: 'tel', optional: true, pattern: '[0-9]*', inputMode: 'numeric', maxLength: 10, hint: 'Enter a 10-digit mobile number.' },
        { name: 'tutor', label: 'Department tutor', optional: true, placeholder: 'Your tutor’s name' },
      ],
    },
    {
      title: 'Your path and interests',
      fields: [
        {
          name: 'paths',
          label: 'Choose your mentoring paths',
          type: 'multichips',
          required: true,
          max: 2,
          wide: true,
          options: Object.values(FRAMEWORKS).map((f) => ({ value: f.key, label: `${f.key} · ${f.want}` })),
        },
        {
          name: 'pathGuidance',
          label: 'Guidance updates by path',
          type: 'info',
          wide: true,
          text: (values) => values.paths.length
            ? `Guidance choices are tailored to ${values.paths.join(' and ')}.`
            : 'Select up to two paths to see matching industries and guidance choices.',
        },
        { name: 'industries', label: 'Industries you are interested in', type: 'multichips', max: 3, wide: true, options: PROFILE_INDUSTRIES.filter((i) => i !== 'Other') },
        {
          name: 'help',
          label: 'Where you want guidance',
          type: 'pathGuides',
          required: true,
          wide: true,
          options: [],
        },
        { name: 'skills', label: 'Skills you have', optional: true, wide: true, placeholder: 'e.g. Python, CAD, circuit design' },
        { name: 'project', label: 'A project, internship or paper you could present', type: 'textarea', optional: true, wide: true, placeholder: 'You present this to your mentor in Session 2' },
      ],
    },
  ],
  coordinator: [
    {
      title: 'About you',
      fields: [
        { name: 'name', label: 'Full name', required: true },
        { name: 'gender', label: 'Gender', type: 'select', optional: true, options: GENDER_OPTIONS, placeholder: 'Select your gender' },
        { name: 'staffId', label: 'Staff ID', required: true },
        { name: 'designation', label: 'Designation', type: 'select', required: true, options: ['Professor', 'Associate Professor', 'Assistant Professor', 'Other'], placeholder: 'Select' },
        { name: 'dept', label: 'Department', type: 'select', required: true, options: DEPARTMENTS, placeholder: 'Select your department' },
        { name: 'email', label: 'Staff email', type: 'email', required: true },
        { name: 'mobile', label: 'Mobile number', type: 'tel', optional: true, pattern: '[0-9]*', inputMode: 'numeric', maxLength: 10, hint: 'Enter a 10-digit mobile number.' },
      ],
    },
    {
      title: 'Your role in the program',
      fields: [
        { name: 'programRole', label: 'Role', type: 'chips', required: true, wide: true, options: Object.keys(DUTIES) },
        { name: 'duties', label: 'What this role does', type: 'info', wide: true, text: (v) => DUTIES[v.programRole] || 'Choose a role to see what it does.' },
        { name: 'batch', label: 'Batch or class you tutor', optional: true, wide: true, placeholder: 'e.g. 3rd year, Section A' },
        { name: 'consent', label: 'I confirm these details are correct', missing: 'confirmation that the details are correct', type: 'check', required: true, wide: true },
      ],
    },
  ],
};

const MULTI = new Set(['multichips']);
const emptyValue = (field) => (
  field.defaultValue !== undefined
    ? field.defaultValue
    : MULTI.has(field.type)
      ? []
      : field.type === 'check'
        ? false
        : field.type === 'file'
          ? null
          : ''
);
const sectionsForRole = (role) => [
  ...FORMS[role],
  ACCOUNT_SECTION,
];
const editableSectionsForRole = (role) => FORMS[role];
const LEGACY_MENTOR_REQUIRED = new Set([
  'name', 'batch', 'studyDepartment', 'email', 'city', 'role', 'org', 'industry', 'experience', 'bio', 'tracks',
]);
const LEGACY_WORK_FIELDS = new Set(['role', 'org', 'industry', 'experience', 'expertise', 'bio']);
const sectionsForValidationMode = (role, editingProfile, mode) => {
  if (role === 'mentor' && mode === 'legacy') {
    const about = FORMS.mentor[0];
    const organizationFields = FORMS.mentor[1].fields
      .filter((field) => LEGACY_WORK_FIELDS.has(field.name))
      .map((field) => ({ ...field, required: LEGACY_MENTOR_REQUIRED.has(field.name), optional: !LEGACY_MENTOR_REQUIRED.has(field.name) }));
    const resume = { ...FORMS.mentor[3].fields[0], required: !editingProfile };
    const mentoring = {
      ...FORMS.mentor[4],
      fields: FORMS.mentor[4].fields
        .filter((field) => field.name !== 'trackMatchingNotice')
        .map((field) => field.name === 'tracks' ? { ...field, required: true, optional: false } : field),
    };
    return [
      {
        ...about,
        fields: about.fields.map((field) => ({
          ...field,
          required: LEGACY_MENTOR_REQUIRED.has(field.name),
          optional: !LEGACY_MENTOR_REQUIRED.has(field.name),
        })),
      },
      { title: 'Your work', fields: [...organizationFields, resume] },
      mentoring,
      ...(!editingProfile ? [ACCOUNT_SECTION] : []),
    ];
  }
  const sections = editingProfile ? editableSectionsForRole(role) : sectionsForRole(role);
  return sections.map((section) => ({
    ...section,
    fields: section.fields.map((field) =>
      field.name === 'resume' && editingProfile ? { ...field, required: false } : field
    ),
  }));
};
const initialValues = () =>
  Object.fromEntries(
    Object.entries(FORMS).map(([role, sections]) => {
      const values = {};
      sectionsForRole(role).forEach((s) => s.fields.forEach((f) => (values[f.name] = emptyValue(f))));
      return [role, values];
    })
  );

const profileValuesFromProfile = (role, profile = {}) => {
  const values = Object.fromEntries(
    editableSectionsForRole(role).flatMap((section) =>
      section.fields.map((field) => [
        field.name,
        field.type === 'file'
          ? null
          : field.name === 'paths'
            ? (Array.isArray(profile.paths) && profile.paths.length ? profile.paths : profile.path ? [profile.path] : [])
            : profile[field.name] ?? emptyValue(field),
      ])
    )
  );
  if (role === 'mentee') {
    const guidanceOptions = guidanceForPaths(values.paths);
    values.help = (Array.isArray(values.help) ? values.help : [])
      .filter((item) => guidanceOptions.includes(item));
    if (!values.paths.includes('STAR')) values.industries = [];
  }
  return values;
};

/** How a missing field is named in "Still needed: …" (keeps acronyms such as PSG and ID). */
const missingName = (field) =>
  field.missing || (/^[A-Z]{2}/.test(field.label) ? field.label : field.label.charAt(0).toLowerCase() + field.label.slice(1));

const isFilled = (value) => (Array.isArray(value) ? value.length > 0 : typeof value === 'boolean' ? value : String(value ?? '').trim() !== '');

const DONE = {
  mentor: {
    title: 'Profile submitted for review',
    body: 'Your profile and resume have been sent to a principal for review. You can sign in to the mentor portal after approval.',
    to: '/login?role=mentor',
    cta: 'Sign in',
  },
  mentee: { title: 'Profile saved', body: 'Your profile is ready. Sign in to request a mentor.', to: '/login?role=student', cta: 'Sign in' },
  coordinator: {
    title: 'Coordinator profile saved',
    body: 'Your program-team account is ready. Sign in to view sessions, attendance and progress for the department selected on your profile.',
    to: '/login?role=coordinator',
    cta: 'Go to sign in',
  },
};

function preview(role, v) {
  if (role === 'mentor') {
    return {
      label: 'How students see you in the mentor directory',
      name: v.name,
      line: (v.role || 'Your role') + (v.org ? ` · ${v.org}` : ''),
      chips: [
        { label: v.industry || 'Industry', bg: 'var(--navy)', ink: '#fff' },
        ...v.tracks.map((t) => ({ label: `${t} · ${TRACK_FRAMEWORK[t]}`, bg: frameworkOfTrack(t).tint, ink: frameworkOfTrack(t).ink })),
      ],
      meta: [
        v.batch && `PSG Tech batch ${v.batch}`,
        v.city,
        `${v.pods === '2' ? '2 pods · 10 students' : '1 pod · 5 students'}${v.format ? ` · ${v.format}` : ''}`,
      ],
      text: v.bio,
      placeholder: 'Your short bio appears here.',
    };
  }
  if (role === 'mentee') {
    const selectedPaths = Array.isArray(v.paths) ? v.paths : (v.path ? [v.path] : []);
    return {
      label: 'How your mentor sees you',
      name: v.name,
      line: `${v.dept || 'Department'} · ${v.year || 'Year'}`,
      chips: [
        ...selectedPaths.map((key) => FRAMEWORKS[key]).filter(Boolean).map((f) => ({ label: `${f.key} · ${f.name}`, bg: f.tint, ink: f.ink })),
        ...v.industries.map((i) => ({ label: i, bg: 'var(--chip-soft)', ink: 'var(--navy)' })),
      ],
      meta: [
        v.tutor && `Tutor: ${v.tutor}`,
        v.help.length > 0 && `Wants guidance on: ${v.help.join(', ').toLowerCase()}`,
      ],
      text: v.project,
      placeholder: 'Your project, internship or paper appears here.',
    };
  }
  return {
    label: 'How mentors and students see you',
    name: v.name,
    line: `${v.designation || 'Designation'} · ${v.dept || 'Department'}`,
    chips: [
      ...(v.programRole ? [{ label: v.programRole, bg: 'var(--gold)', ink: 'var(--navy)' }] : []),
    ],
    meta: [v.batch && `Tutors ${v.batch}`, v.email],
    text: '',
    placeholder: DUTIES[v.programRole] || 'Choose a role to see what it does.',
  };
}

export default function Biodata() {
  const { search } = useLocation();
  const { user, status, error: authError, refreshUser, replaceUser } = useAuth();
  const asked = new URLSearchParams(search).get('role');
  const [role, setRole] = useState(FORMS[asked] ? asked : 'mentor');
  const [values, setValues] = useState(initialValues);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [profileReady, setProfileReady] = useState(false);
  const [profileValidationMode, setProfileValidationMode] = useState(null);
  const [profileModeError, setProfileModeError] = useState('');
  const [masterDataError, setMasterDataError] = useState('');
  const [masterOptions, setMasterOptions] = useState({ departments: DEPARTMENTS, batches: PSG_BATCHES });

  const editingProfile = status === 'authenticated' && ['mentor', 'mentee', 'coordinator'].includes(user?.role);
  const editingMentor = editingProfile && user.role === 'mentor';
  const activeRole = editingProfile ? user.role : role;
  const v = values[activeRole];
  const profileHome = {
    mentor: '/mentor',
    mentee: '/student',
    coordinator: '/dashboard',
  }[activeRole];
  const roleLabel = {
    mentor: 'mentor',
    mentee: 'mentee',
    coordinator: 'coordinator',
  }[activeRole];

  usePageTitle(editingProfile ? `Edit ${roleLabel} profile` : 'Create your profile');

  useEffect(() => {
    let active = true;
    getProfileValidationMode()
      .then((mode) => {
        if (active) setProfileValidationMode(mode);
      })
      .catch((requestError) => {
        if (active) setProfileModeError(requestError.message || 'Unable to load profile validation settings.');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getPublicMasterOptions('departments'), getPublicMasterOptions('batches')])
      .then(([departmentResult, batchResult]) => {
        if (!active) return;
        setMasterOptions({
          departments: departmentResult.managed ? departmentResult.items.map((item) => item.name) : DEPARTMENTS,
          batches: batchResult.managed ? batchResult.items.map((item) => item.name) : PSG_BATCHES,
        });
      })
      .catch(() => {
        if (active) setMasterDataError('Unable to load department and batch options. Existing choices are shown.');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (editingProfile && user) {
      setRole(user.role);
      setValues((current) => ({
        ...current,
        [user.role]: { ...current[user.role], ...profileValuesFromProfile(user.role, user.profile) },
      }));
      setProfileReady(true);
    }
  }, [editingProfile, user]);

  const effectiveValidationMode = profileValidationMode || 'updated';
  const formValues = activeRole === 'mentee' && effectiveValidationMode === 'legacy'
    ? { ...v, path: v.path || v.paths[0] || '' }
    : v;
  const sections = sectionsForValidationMode(activeRole, editingProfile, effectiveValidationMode)
    .map((section) => ({
      ...section,
      fields: section.fields.map((originalField) => {
        const field = originalField.name === 'studyDepartment' || originalField.name === 'dept'
          ? { ...originalField, options: masterOptions.departments }
          : originalField.name === 'batch'
            ? { ...originalField, options: masterOptions.batches }
            : originalField;
        return editingProfile && (
          field.name === 'email' ||
          (field.name === 'studyDepartment' && activeRole === 'mentor') ||
          (field.name === 'dept' && ['mentee', 'coordinator'].includes(activeRole))
        )
          ? {
            ...field,
            type: 'info',
            text: (values) => values[field.name] || 'Not provided',
          }
          : field.name === 'programRole' && activeRole === 'coordinator' && editingProfile
            ? {
              ...field,
              type: 'info',
              text: (values) => `${values.programRole || 'Not provided'} · This role cannot be changed after profile creation.`,
            }
            : field.name === 'resume' && editingProfile
              ? { ...field, required: false }
              : field;
      }),
    }));
  const visibleSections = sections.map((section) => ({
    ...section,
    fields: section.fields.flatMap((field) => {
      if (activeRole !== 'mentee') return [field];
      if (field.name === 'pathGuidance' && effectiveValidationMode === 'legacy') return [];
      if (field.name === 'paths' && effectiveValidationMode === 'legacy') {
        return [{ ...field, name: 'path', label: 'Your path', type: 'chips', max: undefined }];
      }
      const selectedPaths = effectiveValidationMode === 'legacy'
        ? (formValues.path ? [formValues.path] : [])
        : formValues.paths;
      if (field.name === 'industries' && effectiveValidationMode === 'updated' && !selectedPaths.includes('STAR')) return [];
      if (field.name === 'help') {
        return [{
          ...field,
          options: guidanceForPaths(effectiveValidationMode === 'legacy' ? ['STAR', 'GRAD', 'IDEA'] : selectedPaths),
        }];
      }
      return [field];
    }),
  }));
  const mentorSections = activeRole === 'mentor'
    ? [
      ...visibleSections.slice(0, 1),
      ...(effectiveValidationMode === 'updated'
        ? [{ title: 'Mentor work form instructions', notice: MENTOR_WORK_NOTICE, fields: [] }]
        : []),
      ...visibleSections.slice(1),
    ]
    : visibleSections;
  const visibleFormSections = activeRole === 'mentor' ? mentorSections : visibleSections;
  const required = visibleFormSections.flatMap((s) => s.fields.filter((f) => f.required));
  const missing = required.filter((f) => !isFilled(formValues[f.name]));
  const collegeEmailValid =
    activeRole !== 'mentee' || /^[^\s@]+@psgtech\.ac\.in$/i.test(String(formValues.email ?? '').trim());
  const emailFormatValid = !formValues.email || emailValid(formValues.email);
  const passwordValid = editingProfile || (formValues.password.length >= 8 && new TextEncoder().encode(formValues.password).length <= 72);
  const passwordMatches = editingProfile || formValues.password === formValues.confirmPassword;
  const done = required.filter(
    (field) =>
      isFilled(formValues[field.name]) &&
      (field.name !== 'password' || passwordValid) &&
      (field.name !== 'confirmPassword' || passwordMatches) &&
      (field.name !== 'email' || collegeEmailValid)
  ).length;
  const mobileValidForRole = mobileValid(formValues.mobile);
  const yearValid = effectiveValidationMode === 'legacy'
    || activeRole !== 'mentor'
    || establishmentYearValid(formValues.yearEstablished);
  const bioLengthsValid = effectiveValidationMode === 'legacy'
    || activeRole !== 'mentor'
    || [formValues.bio, formValues.entrepreneurBio].every((bio) => String(bio || '').length <= 500);
  const linkedinValid = effectiveValidationMode === 'legacy'
    || activeRole !== 'mentor'
    || httpUrlValid(formValues.linkedin);
  const workFormValid = activeRole !== 'mentor'
    || effectiveValidationMode === 'legacy'
    || Boolean(
      (formValues.org && formValues.industry)
      || (formValues.enterpriseName && establishmentYearValid(formValues.yearEstablished))
    );
  const validationModeReady = Boolean(profileValidationMode);
  const complete = done === required.length
    && mobileValidForRole
    && collegeEmailValid
    && emailFormatValid
    && yearValid
    && bioLengthsValid
    && linkedinValid
    && workFormValid
    && validationModeReady;
  const missingLabels = [
    ...missing.map(missingName),
    !passwordValid && formValues.password ? 'a password of at least 8 characters' : null,
    !passwordMatches && formValues.confirmPassword ? 'matching passwords' : null,
    !collegeEmailValid ? 'a college email ending in @psgtech.ac.in' : null,
    !emailFormatValid ? 'a valid email address' : null,
    !mobileValidForRole ? 'a valid 10-digit mobile number' : null,
    !yearValid ? 'a valid establishment year' : null,
    !bioLengthsValid ? 'bios of 500 characters or fewer' : null,
    !linkedinValid ? 'a valid LinkedIn URL' : null,
    !workFormValid ? 'complete the minimum details for Form 2 or Form 3' : null,
  ].filter(Boolean);
  const pv = preview(activeRole, formValues);

  const pickRole = (key) => {
    if (editingProfile) return;
    setRole(key);
    setSubmitted(false);
    setError('');
  };
  const setField = (name) => (value) => {
    const nextValue = name === 'mobile' ? String(value).replace(/\D/g, '').slice(0, 10) : value;
    setValues((current) => {
      const currentValues = current[activeRole];
      const updatedValues = { ...currentValues, [name]: nextValue };

      // Keep only guidance that belongs to the mentee's currently selected path(s).
      if (activeRole === 'mentee' && (name === 'path' || name === 'paths')) {
        const currentGuides = Array.isArray(currentValues.help) ? currentValues.help : [];
        const selectedPaths = name === 'paths' ? nextValue : (nextValue ? [nextValue] : []);
        const allowedGuides = guidanceForPaths(selectedPaths);
        updatedValues.help = currentGuides.filter((guide) => allowedGuides.includes(guide));
      }

      return { ...current, [activeRole]: updatedValues };
    });
    setError('');
  };
  const submit = async (event) => {
    event.preventDefault();
    if (!complete) return;

    setSaving(true);
    setError('');
    try {
      if (editingProfile) {
        const { password: _password, confirmPassword: _confirmPassword, ...profile } = formValues;
        if (activeRole === 'mentee') {
          profile.path = effectiveValidationMode === 'legacy' ? formValues.path : formValues.paths[0] || '';
          profile.paths = effectiveValidationMode === 'legacy' ? [profile.path] : formValues.paths;
        }
        const result = await updateProfile(activeRole, profile);
        replaceUser(result.user);
      } else {
        const { password, confirmPassword: _confirmPassword, ...profile } = formValues;
        if (activeRole === 'mentee') {
          profile.path = effectiveValidationMode === 'legacy' ? formValues.path : formValues.paths[0] || '';
          profile.paths = effectiveValidationMode === 'legacy' ? [profile.path] : formValues.paths;
        }
        await registerProfile({ role: activeRole, profile, password });
        setValues((current) => ({
          ...current,
          [activeRole]: { ...current[activeRole], password: '', confirmPassword: '' },
        }));
      }
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading') {
    return <main className="container page-main" role="status">Checking your sign-in…</main>;
  }
  if (status === 'error') {
    return (
      <main className="container page-main">
        <div className="card stack" role="alert">
          <p>Unable to verify your sign-in: {authError.message}</p>
          <button type="button" className="btn btn--outline" onClick={refreshUser}>Try again</button>
        </div>
      </main>
    );
  }
  if (status === 'authenticated' && !editingProfile) {
    const home = {
      mentee: '/student',
      coordinator: '/dashboard',
      principal: '/principal',
    }[user?.role] || '/';
    return <Navigate to={home} replace />;
  }
  if (editingProfile && !profileReady) {
    return <main className="container page-main" role="status">Loading your profile…</main>;
  }

  return (
    <div className="page-soft">
      <header className="site-header">
        <div className="container site-header__inner" style={{ justifyContent: 'space-between' }}>
          <Brand />
          {editingProfile ? (
            <Link to={profileHome} className="btn btn--outline-light btn--sm" style={{ borderWidth: 1 }}>
              Back to {roleLabel} dashboard
            </Link>
          ) : (
            <span className="row" style={{ '--gap': '8px 14px', color: 'var(--line-2)', fontSize: 15 }}>
              Already registered?
              <Link to="/login" className="btn btn--outline-light btn--sm" style={{ borderWidth: 1 }}>
                Sign in
              </Link>
            </span>
          )}
        </div>
      </header>
      <div className="subnav">
        <div className="container subnav__inner" style={{ minHeight: 48 }}>
          <nav aria-label="Breadcrumb" className="row small" style={{ '--gap': '6px' }}>
            <Link to={editingProfile ? profileHome : '/login'} style={{ fontWeight: 700, textDecoration: 'none' }}>
              {editingProfile ? `${roleLabel[0].toUpperCase()}${roleLabel.slice(1)} dashboard` : 'Sign in'}
            </Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page" style={{ fontWeight: 700 }}>
              {editingProfile ? 'My profile' : 'Bio-data'}
            </span>
          </nav>
        </div>
      </div>

      <main className="container page-main">
        <div className="page-title">
          <p className="eyebrow">Bio-data</p>
          <h1 className="h2">{editingProfile ? `Edit your ${roleLabel} profile` : 'Create your profile'}</h1>
          <p className="sub" style={{ fontSize: 18 }}>
            Tell us about yourself so the program team can form the right pods. Fields marked{' '}
            <span className="field__req" style={{ fontWeight: 700 }}>
              *
            </span>{' '}
            are required.
          </p>
        </div>
        {profileModeError ? <p className="status status--warn" role="alert">{profileModeError}</p> : null}
        {masterDataError ? <p className="status status--warn" role="alert">{masterDataError}</p> : null}
        {!profileValidationMode && !profileModeError ? <p className="status" role="status">Loading profile validation mode…</p> : null}
        {profileValidationMode === 'legacy' ? (
          <p className="status status--info" role="status">The previous profile form and validation rules are active.</p>
        ) : null}

        {!editingProfile ? (
          <div className="grid-auto" style={{ '--min': '250px', '--gap': '12px' }} role="group" aria-label="I am filling this in as">
            {ROLES.map((r) => (
              <button key={r.key} type="button" className={'role-card' + (activeRole === r.key ? ' is-on' : '')} aria-pressed={activeRole === r.key} onClick={() => pickRole(r.key)}>
                <span className={'icon-circle ' + r.tone} style={{ width: 46, height: 46 }}>
                  <Icon name={r.icon} size={22} />
                </span>
                <span className="stack" style={{ '--gap': '0' }}>
                  <span className="role-card__title">{r.title}</span>
                  <span className="slate small">{r.sub}</span>
                </span>
              </button>
            ))}
          </div>
        ) : null}

        <form className="split" onSubmit={submit} noValidate>
          <div className="split__main stack" style={{ '--gap': '20px' }}>
            {visibleFormSections.map((section, i) => (
              section.notice ? (
                <div key={section.title} className="bio-info bio-info--center" role="note">
                  <strong>Mentor form instructions</strong>
                  <ol>
                    {section.notice.map((instruction) => <li key={instruction}>{instruction}</li>)}
                  </ol>
                  <span>Upload your resume once in the Resume section below.</span>
                </div>
              ) : (
                <section key={section.title} className="card stack" style={{ '--gap': '18px' }} aria-labelledby={`${activeRole}-s${i}`}>
                  <div className="numbered-title">
                    <span className="numbered-title__n" aria-hidden="true">
                      {i + 1}
                    </span>
                    <h2 id={`${activeRole}-s${i}`} className="title">
                      {section.title}
                    </h2>
                  </div>
                  <div className="bio-grid">
                    {section.fields.map((field) => (
                      <div key={field.name} className={field.wide ? 'bio-grid__wide' : undefined}>
                        <FormField field={field} values={formValues} onChange={setField(field.name)} idPrefix={activeRole} currentResume={editingMentor ? user.resume : null} />
                      </div>
                    ))}
                  </div>
                </section>
              )
            ))}
          </div>

          <aside className="split__side stack" style={{ '--gap': '16px' }} aria-label="Profile summary">
            <div className="card stack" style={{ '--gap': '8px', padding: '20px 22px' }}>
              <span className="kicker">Profile completion</span>
              <span className="bio-done">
                {done} of {required.length} required fields
              </span>
              <div className="bio-meter" aria-hidden="true">
                <div className="bio-meter__fill" style={{ width: `${pct(done, required.length)}%` }} />
              </div>
              <span className="slate small">
                {complete
                  ? 'All required fields are complete.'
                  : missingLabels.length > 0
                    ? `Still needed: ${missingLabels.join(', ')}.`
                    : 'Complete the required fields to save your profile.'}
              </span>
            </div>

            <div className="card card--gold stack" style={{ '--gap': '12px', padding: '20px 22px' }}>
              <span className="kicker" style={{ color: 'var(--gold-text)' }}>
                {pv.label}
              </span>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <span className="avatar avatar--lg tone-navy" aria-hidden="true">
                  {initials(pv.name)}
                </span>
                <span className="stack" style={{ '--gap': '0', minWidth: 0 }}>
                  <span className="bio-preview__name">{pv.name || 'Your name'}</span>
                  <span className="slate small">{pv.line}</span>
                </span>
              </div>
              <div className="row" style={{ '--gap': '6px' }}>
                {pv.chips.map((c) => (
                  <span key={c.label} className="chip" style={{ background: c.bg, color: c.ink }}>
                    {c.label}
                  </span>
                ))}
              </div>
              <ul className="list-reset stack slate small" style={{ '--gap': '4px' }}>
                {pv.meta.filter(Boolean).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <p className="slate small" style={{ fontStyle: pv.text ? 'normal' : 'italic' }}>
                {pv.text || pv.placeholder}
              </p>
            </div>

            {submitted ? (
              <div className="card stack" style={{ '--gap': '12px', padding: '20px 22px' }} role="status">
                <span className="icon-circle tone-good" style={{ width: 48, height: 48 }}>
                  <Icon name="check" size={24} strokeWidth={2.6} />
                </span>
                <h2 className="h3" style={{ fontSize: 24 }}>
                  {editingProfile ? 'Profile saved' : DONE[activeRole].title}
                </h2>
                <p className="slate">
                  {editingProfile
                    ? activeRole === 'mentor'
                      ? 'Your profile changes have been saved. Your mentor approval status has not changed.'
                      : 'Your profile changes have been saved.'
                    : DONE[activeRole].body}
                </p>
                <Link to={editingProfile ? profileHome : DONE[activeRole].to} className="btn btn--gold btn--block">
                  {editingProfile ? `Back to ${roleLabel} dashboard` : DONE[activeRole].cta}
                </Link>
                <button type="button" className="btn btn--outline btn--sm" onClick={() => setSubmitted(false)}>
                  Edit profile
                </button>
              </div>
            ) : (
              <div className="card stack" style={{ '--gap': '10px', padding: '20px 22px' }}>
                {error ? (
                  <p className="status status--warn" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="btn btn--gold btn--lg btn--block" disabled={!complete || saving}>
                  {saving ? 'Saving profile…' : 'Save profile'}
                </button>
              </div>
            )}
          </aside>
        </form>
      </main>
    </div>
  );
}

function FormField({ field, values, onChange, idPrefix, currentResume }) {
  const id = `${idPrefix}-${field.name}`;
  const value = values[field.name];
  const common = { label: field.label, required: field.required, optional: field.optional };
  switch (field.type) {
    case 'file':
      return (
        <div className="field">
          <label className="field__label" htmlFor={id}>
            {field.label}{field.required ? <span className="field__req" aria-hidden="true"> *</span> : null}
          </label>
          <input
            id={id}
            name={id}
            className="control"
            type="file"
            accept={field.accept}
            aria-required={field.required}
            onChange={(event) => onChange(event.target.files?.[0] || null)}
          />
          {currentResume ? (
            <span className="field__hint">
              Current resume: {currentResume.originalName}. Leave empty to keep it.
            </span>
          ) : null}
          {field.hint ? <span className="field__hint">{field.hint}</span> : null}
          {value?.name ? <span className="field__hint">Selected: {value.name}</span> : null}
        </div>
      );
    case 'select':
      return <SelectField id={id} {...common} value={value} onChange={onChange} options={field.options} placeholder={field.placeholder} hint={field.hint} />;
    case 'textarea':
      return (
        <div className="stack" style={{ '--gap': '4px' }}>
          <TextField id={id} {...common} multiline rows={field.rows} value={value} onChange={onChange} placeholder={field.placeholder} />
          {field.counter ? (
            <span className="field__hint" style={{ alignSelf: 'flex-end' }}>
              {String(value || '').length} / {field.counter} characters
            </span>
          ) : null}
        </div>
      );
    case 'chips':
      return <ChipField legend={field.label} required={field.required} optional={field.optional} options={field.options} value={value} onChange={onChange} />;
    case 'multichips':
      return <ChipField multiple max={field.max} legend={field.label} required={field.required} optional={field.optional} options={field.options} value={value} onChange={onChange} />;
    case 'pathGuides':
      return (
        <PathGuideField
          field={field}
          path={values.path}
          paths={values.paths}
          value={value}
          onChange={onChange}
        />
      );
    case 'check':
      return <CheckField id={id} label={field.label} required={field.required} checked={value} onChange={onChange} />;
    case 'info':
      return (
        <div className="bio-info">
          <span className="kicker" style={{ color: 'var(--gold-ink)' }}>
            {field.label}
          </span>
          <span>{field.text(values)}</span>
        </div>
      );
    default:
      return (
        <TextField
          id={id}
          {...common}
          type={field.type || 'text'}
          value={value}
          onChange={onChange}
          placeholder={field.placeholder}
          hint={field.hint}
          minLength={field.minLength}
          maxLength={field.maxLength}
          autoComplete={field.autoComplete}
          pattern={field.pattern}
          inputMode={field.inputMode}
        />
      );
  }
}

function PathGuideField({ field, path, paths = [], value = [], onChange }) {
  const selected = Array.isArray(value) ? value : [];
  const activePaths = Array.isArray(paths) && paths.length
    ? paths
    : path
      ? [path]
      : [];

  const toggleGuide = (guide) => {
    onChange(
      selected.includes(guide)
        ? selected.filter((item) => item !== guide)
        : [...selected, guide]
    );
  };

  return (
    <fieldset className="fieldset">
      <legend>
        {field.label}
        {field.required ? <span className="field__req" aria-hidden="true"> *</span> : null}
      </legend>
      <div className="stack" style={{ '--gap': '12px' }}>
        {activePaths.map((framework) => {
          const guides = guidanceForPaths([framework]);
          return (
            <div
              key={framework}
              className="stack"
              style={{ '--gap': '6px' }}
              role="group"
              aria-label={`${framework} guidance`}
            >
              <span className="kicker">{framework}</span>
              <div className="row" style={{ '--gap': '8px' }}>
                {guides.map((guide) => {
                  const isSelected = selected.includes(guide);
                  return (
                    <ToggleChip
                      key={guide}
                      on={isSelected}
                      check
                      onClick={() => toggleGuide(guide)}
                    >
                      {guide}
                    </ToggleChip>
                  );
                })}
              </div>
            </div>
          );
        })}
        {activePaths.length === 0 ? (
          <p className="field__hint">Select a mentoring path to see its guidance choices.</p>
        ) : null}
      </div>
    </fieldset>
  );
}
