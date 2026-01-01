import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import EmberObject from '@ember/object';

const fbAppId = '1565218020393850';
const fbAccessToken = 'EAAWPjrgaA3oBACymCMWIFlbLxy4Xbw1ZAQg3ApKwudSE1EXu95fxla0FOEQRxDm8IYZBiFNZBq9C1aytoTnpUXCsUnaYL594xl8yFhap1pmlfNbkHPerPFI8c8YLMquc92e5br7qIdCgmgumBzTu0PDnbWij6Bzs7vtaMWGNbeAGhXb893zc1k2Q2g32IaPVBRn4xn8igZDZD';

module('Unit | Service | fb', function(hooks) {
  setupTest(hooks);

  hooks.beforeEach(function() {
    window.FB = undefined;
    
    // Mock config
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        appId: fbAppId,
        version: 'v2.10'
      }
    }));

    // We can't easily setAccessToken on the service instance before it's created if we lookup it.
    // But we can lookup and set.
    let service = this.owner.lookup('service:fb');
    service.setAccessToken(fbAccessToken);
  });

  test('it exists', function(assert) {
    let service = this.owner.lookup('service:fb');
    assert.ok(service);
  });

  test('FBInit define FB on window', async function(assert) {
    assert.expect(1);
    let service = this.owner.lookup('service:fb');
    
    await service.FBInit({
      appId: fbAppId,
      version: 'v2.10'
    });
    assert.ok(window.FB);
  });

  test('FBInit loads localized version', async function(assert) {
    assert.expect(2);
    let service = this.owner.lookup('service:fb');

    await service.FBInit({
      appId: fbAppId,
      version: 'v2.10',
      locale: 'es_ES'
    });
    
    assert.strictEqual(service.locale, 'es_ES', 'locale is localized');
    assert.ok(window.FB);
  });

  test('fails with no app ID', async function(assert) {
    assert.expect(1);
    
    // Re-register config to be empty
    this.owner.register('config:environment', EmberObject.create());
    
    // We need a fresh service or reset it. 
    // Since services are singletons, we should destroy the old one or just rely on new test context?
    // setupTest creates a new container per test, so it's fresh.
    let service = this.owner.lookup('service:fb');

    try {
        await service.FBInit();
    } catch (reason) {
        assert.ok(reason);
    }
  });

  test('init get skipped', async function(assert) {
    assert.expect(2);
    
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        skipInit: true
      }
    }));
    
    let service = this.owner.lookup('service:fb');

    let response = await service.FBInit();
    assert.ok(response);
    assert.strictEqual(response, 'skip init');
  });

  test('get user data', async function(assert) {
    assert.expect(2);
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        skipInit: true
      }
    }));
    let service = this.owner.lookup('service:fb');
    
    window.FB = {
      api(path, method, params, cb) {
        assert.strictEqual(path, '/me');
        cb({ name: 'Test User' });
      }
    };

    let response = await service.api('/me');
    assert.deepEqual(response, { name: 'Test User' });
  });

  test('fail to fetch user data with a bad token', async function(assert) {
    assert.expect(1);
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        skipInit: true
      }
    }));
    let service = this.owner.lookup('service:fb');
    service.setAccessToken('foo');
    service.refreshToken = false;

    window.FB = {
      api(path, method, params, cb) {
         // Simulate error
         cb({ error: { code: 190, message: 'Invalid token' } });
      }
    };

    try {
        await service.api('/me');
        assert.ok(false, "promise should not be fulfilled");
    } catch (reason) {
        assert.deepEqual(reason, { code: 190, message: 'Invalid token' });
    }
  });

  test('getLoginStatus', async function(assert) {
    assert.expect(2);
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        skipInit: true
      }
    }));
    let service = this.owner.lookup('service:fb');

    window.FB = {
      getLoginStatus(f) {
        assert.ok('calls FB.getLoginStatus');
        f.call(window, 'OK');
      }
    };

    let result = await service.getLoginStatus();
    assert.strictEqual(result, 'OK');
  });

  test('login', async function(assert) {
    assert.expect(2);
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        skipInit: true
      }
    }));
    let service = this.owner.lookup('service:fb');

    const fakeResp = {
      authResponse: {
        accessToken: 'foo'
      }
    };
    window.FB = {
      login(f) {
        assert.ok('calls FB.login');
        f.call(window, fakeResp);
      }
    };

    let result = await service.login();
    assert.deepEqual(result, fakeResp, 'returns the Facebook response');
  });

  test('login when it fails', async function(assert) {
    assert.expect(2);
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        skipInit: true
      }
    }));
    let service = this.owner.lookup('service:fb');

    window.FB = {
      login(f) {
        assert.ok('calls FB.login');
        f.call(window, 'foo');
      }
    };

    try {
        await service.login();
    } catch (e) {
        assert.ok('rejects');
    }
  });

  test('logout', async function(assert) {
    assert.expect(2); // calls FB.logout + promise resolves
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        skipInit: true
      }
    }));
    let service = this.owner.lookup('service:fb');

    window.FB = {
      logout(f) {
        assert.ok('calls FB.logout');
        f.call(window, 'OK');
      }
    };

    await service.logout();
    assert.ok(true); // ensure it resolves
  });

  test('getAuthResponse', function(assert) {
    assert.expect(1);
    this.owner.register('config:environment', EmberObject.create({
      FB: {
        skipInit: true
      }
    }));
    // We need to just call the method on service
    // But we need to mock window.FB before usage?
    // service.getAuthResponse() calls window.FB.getAuthResponse() directly.
    
    window.FB = {
      getAuthResponse() {
        assert.ok('calls FB.getAuthResponse');
      }
    };
    
    let service = this.owner.lookup('service:fb');
    service.getAuthResponse();
  });
});
