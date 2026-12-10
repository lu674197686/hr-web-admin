import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/dashboard' },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import('@/views/dashboard/DashboardView.vue'),
      meta: { title: '报表看板' },
    },
    {
      path: '/employees',
      name: 'employees',
      component: () => import('@/views/employee/EmployeeView.vue'),
      meta: { title: '员工管理' },
    },
    {
      path: '/roles',
      name: 'roles',
      component: () => import('@/views/role/RoleView.vue'),
      meta: { title: '角色管理' },
    },
    {
      path: '/departments',
      name: 'departments',
      component: () => import('@/views/department/DepartmentView.vue'),
      meta: { title: '部门管理' },
    },
    {
      path: '/salary',
      name: 'salary',
      component: () => import('@/views/salary/SalaryView.vue'),
      meta: { title: '薪资管理' },
    },
    {
      path: '/attendance',
      name: 'attendance',
      component: () => import('@/views/attendance/AttendanceView.vue'),
      meta: { title: '考勤管理' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
  ],
})

export default router
