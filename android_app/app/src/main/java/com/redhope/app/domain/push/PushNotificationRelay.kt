package com.redhope.app.domain.push

import com.redhope.app.domain.model.PushNotification
import com.redhope.app.domain.repository.BloodRequestRepository
import com.redhope.app.domain.repository.NotificationPresenter
import com.redhope.app.domain.repository.NotificationRepository
import com.redhope.app.domain.repository.PushNotificationSource
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive

/**
 * Keeps the live notification stream connected while the caller's scope is
 * active: shows each notification and refreshes the data it concerns.
 * Reconnects with capped exponential backoff and stops on permanent failures.
 */
class PushNotificationRelay(
    private val source: PushNotificationSource,
    private val presenter: NotificationPresenter,
    private val notificationRepository: NotificationRepository,
    private val bloodRequestRepository: BloodRequestRepository,
    private val initialBackoffMs: Long = 2_000,
    private val maxBackoffMs: Long = 60_000
) {
    suspend fun run() {
        var failures = 0
        while (currentCoroutineContext().isActive) {
            try {
                source.notifications().collect { push ->
                    failures = 0
                    handle(push)
                }
            } catch (cancellation: CancellationException) {
                throw cancellation
            } catch (error: Throwable) {
                if (source.isPermanentFailure(error)) return
            }
            delay(backoffFor(failures++))
        }
    }

    private suspend fun handle(push: PushNotification) {
        presenter.show(push)
        notificationRepository.refreshNotifications()
        if (push.requestId != null) {
            bloodRequestRepository.refreshRequests()
            bloodRequestRepository.refreshMatchedRequests()
        }
    }

    private fun backoffFor(failures: Int): Long =
        (initialBackoffMs shl failures.coerceAtMost(5)).coerceAtMost(maxBackoffMs)
}
